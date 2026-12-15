import { beforeEach, describe, expect, it, vi } from "vitest";
import { createLocalDatabase } from "@/server/local-database";
import { keyCookie, signKey } from "@/server/access";
import { applyChange, getPurchases } from "@/server/purchase-store";
import { testStripe } from "@/server/payments/test-stripe";
import { hashDevice } from "@/server/visitor";
import { POST as checkAgain } from "./audits/[publicId]/check/route";
import { GET as daily } from "./cron/weekly/route";
import { POST as checkout } from "./stripe/checkout/route";
import { POST as portal } from "./stripe/portal/route";
import { GET as readEntitlement } from "./audits/[publicId]/entitlement/route";

const PUBLIC_ID = "abcdefghijklmnop";
const SECRET = "a".repeat(32);
const TOKEN = "t".repeat(43);
const CRON = "only-for-this-test-0123456789";
const BUYER = `device=${TOKEN}`;
const { services, ran } = vi.hoisted(() => ({
  services: { current: {} as Record<string, unknown> },
  ran: vi.fn(async () => {}),
}));
vi.mock("@/server/services", () => ({ appServices: async () => services.current }));
vi.mock("@/server/audit-runner", () => ({ runAudit: ran }));

let local: Awaited<ReturnType<typeof createLocalDatabase>>;
let opened: unknown[];
let subscriptionId: string;

beforeEach(async () => {
  vi.stubEnv("CRON_SECRET", CRON);
  for (const level of ["log", "warn"] as const) vi.spyOn(console, level).mockImplementation(() => {});
  ran.mockClear();
  opened = [];
  local = await createLocalDatabase();
  await local.call("create_audit", {
    p_public_id: PUBLIC_ID,
    p_device_hash: "owner",
    p_ip_hash: "ip",
    p_domain: "tidemark.test",
    p_url: "https://tidemark.test/",
    p_name: null,
    p_description: null,
    p_per_day: 3,
    p_daily_budget: 10,
  });
  await local.db.query("update public.audits set status = 'done'");
  const { rows } = await local.db.query<{ id: string }>("select id from public.audits");
  subscriptionId = "sub_1";
  await applyChange(local.call, {
    kind: "purchase",
    eventId: "evt_1",
    eventType: "test",
    auditId: rows[0]?.id ?? "",
    product: "tracker",
    deviceHash: hashDevice(TOKEN, SECRET),
    email: null,
    sessionId: "cs_1",
    customerId: "cus_1",
    subscriptionId,
    status: "active",
    periodEnd: null,
    visitId: null,
  });
  // The full report it paid for has been made.
  await local.db.exec("update public.runs set status = 'done'; update public.audits set status = 'done'");
  services.current = {
    call: local.call,
    hashSecret: SECRET,
    dailyBudget: 10,
    payments: {
      startCheckout: async () => "https://checkout.stripe.com/c/pay/cs_2",
      openBilling: async (subscriber: unknown) => {
        opened.push(subscriber);
        return "https://billing.stripe.com/p/session/1";
      },
    },
  };
});

const post = (handler: typeof portal, cookie: string, body?: unknown) =>
  handler(
    new Request("https://mentioned.test/api", {
      method: "POST",
      headers: { "content-type": "application/json", origin: "https://mentioned.test", cookie },
      ...(body ? { body: JSON.stringify(body) } : {}),
    }),
    { params: Promise.resolve({ publicId: PUBLIC_ID }) },
  );
const become = (status: "active" | "past_due" | "canceled", endsAt: string | null = null) =>
  applyChange(local.call, {
    kind: "subscription",
    eventId: crypto.randomUUID(),
    eventType: "test",
    subscriptionId,
    status,
    periodEnd: null,
    endsAt,
  });
const code = async (response: Response) => (await response.json()).error.code;

async function linkCookie() {
  const [purchase] = await getPurchases(local.call, PUBLIC_ID);
  return keyCookie(PUBLIC_ID, signKey(purchase?.id ?? "", SECRET)).split(";")[0] ?? "";
}

describe("POST /api/stripe/portal", () => {
  const body = { publicId: PUBLIC_ID };

  it("opens the billing page of the subscriber, also when a payment is late", async () => {
    expect(await (await post(portal, BUYER, body)).json()).toEqual({
      url: "https://billing.stripe.com/p/session/1",
    });
    await become("past_due");
    expect((await post(portal, BUYER, body)).status).toBe(200);
    expect(opened).toEqual(Array(2).fill({ customerId: "cus_1", publicId: PUBLIC_ID }));
  });

  it("refuses a stranger and someone who was given the private link", async () => {
    for (const cookie of ["", `device=${"x".repeat(43)}`, await linkCookie()]) {
      const response = await post(portal, cookie, body);
      expect(response.status).toBe(403);
      expect(await code(response)).toBe("not_entitled");
    }
    expect(opened).toEqual([]);
  });
});

describe("a tracker that was cancelled", () => {
  const access = async () => {
    const request = new Request("https://mentioned.test/", { headers: { cookie: BUYER } });
    const context = { params: Promise.resolve({ publicId: PUBLIC_ID }) };
    return (await readEntitlement(request, context)).json();
  };

  it("stays open until its last day, says so, and can be kept after all", async () => {
    await become("active", "2027-01-14T18:14:06.000Z");
    const ending = await access();
    expect(ending).toMatchObject({ tracker: true, ending: { keepsReport: false } });
    expect(new Date(ending.ending.at).toISOString()).toBe("2027-01-14T18:14:06.000Z");
    expect((await post(checkAgain, BUYER)).status).toBe(200);

    await become("active");
    expect(await access()).toMatchObject({ tracker: true, ending: null });
  });

  it("closes when the last day is over", async () => {
    await become("active", "2027-01-14T18:14:06.000Z");
    await become("canceled", "2027-01-14T18:14:06.000Z");
    expect(await access()).toMatchObject({ report: false, tracker: false, ending: null });
  });
});

describe("POST /api/audits/[publicId]/check", () => {
  it("starts a check for the tracker, and from their private link", async () => {
    expect((await post(checkAgain, "")).status).toBe(403);
    expect((await post(checkAgain, await linkCookie())).status).toBe(200);
    expect(await code(await post(checkAgain, BUYER))).toBe("not_ready");
    await local.db.exec("update public.audits set status = 'done'");
    expect(await code(await post(checkAgain, BUYER))).toBe("rate_limited");
  });

  it("starts no check once the models have cost twice the daily budget", async () => {
    await local.db.exec("update public.runs set cost_usd = 10");
    expect(await code(await post(checkAgain, BUYER))).toBe("budget_reached");
    const { rows } = await local.db.query("select from public.runs where trigger = 'manual'");
    expect(rows).toEqual([]);
  });

  it.each(["past_due", "canceled"] as const)("refuses a %s tracker", async (status) => {
    await become(status);
    expect(await code(await post(checkAgain, BUYER))).toBe("not_entitled");
  });
});

describe("POST /api/stripe/checkout for a subscriber whose card failed", () => {
  it("does not sell a second subscription, and still sells one that ended again", async () => {
    const order = { publicId: PUBLIC_ID, product: "tracker", visitId: null };
    expect(await code(await post(checkout, BUYER, order))).toBe("already_bought");
    await become("past_due");
    expect(await code(await post(checkout, BUYER, order))).toBe("already_bought");
    await become("canceled");
    expect((await post(checkout, BUYER, order)).status).toBe(200);
  });
});

describe("GET /api/cron/weekly", () => {
  const visit = (authorization?: string) =>
    daily(
      new Request("https://mentioned.test/api/cron/weekly", {
        headers: authorization ? { authorization } : {},
      }),
      { params: Promise.resolve({}) },
    );

  it("lets in only the daily call", async () => {
    await local.db.exec("update public.audits set next_run_at = now()");
    for (const wrong of [undefined, CRON, "Bearer ", `Bearer ${CRON}x`]) {
      expect((await visit(wrong)).status).toBe(401);
    }
    expect(ran).not.toHaveBeenCalled();
  });

  it("compares the payments with Stripe first, so nobody who left is checked", async () => {
    const stripe = testStripe();
    stripe.subscriptions.set(subscriptionId, { status: "canceled" });
    services.current.payments = stripe.payments;
    await local.db.exec("update public.audits set next_run_at = now()");
    expect(await (await visit(`Bearer ${CRON}`)).json()).toEqual({ checked: 0 });
    expect(await getPurchases(local.call, PUBLIC_ID)).toMatchObject([{ status: "canceled" }]);
  });

  it("still runs the checks when the payments cannot be compared", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    Object.defineProperty(services.current, "payments", {
      get: () => {
        throw new Error("No Stripe key");
      },
    });
    await local.db.exec("update public.audits set next_run_at = now()");
    expect(await (await visit(`Bearer ${CRON}`)).json()).toEqual({ checked: 1 });
  });

  it("runs what is due, and nothing when nothing is", async () => {
    const stripe = testStripe();
    stripe.subscriptions.set(subscriptionId, { status: "active" });
    services.current.payments = stripe.payments;
    expect(await (await visit(`Bearer ${CRON}`)).json()).toEqual({ checked: 0 });
    await local.db.exec("update public.audits set next_run_at = now()");
    expect(await (await visit(`Bearer ${CRON}`)).json()).toEqual({ checked: 1 });
    expect(ran).toHaveBeenCalledExactlyOnceWith(PUBLIC_ID, services.current, expect.anything());
  });
});
