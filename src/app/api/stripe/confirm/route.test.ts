import { beforeEach, describe, expect, it, vi } from "vitest";
import { entitlementFor } from "@/lib/entitlement-rules";
import { createLocalDatabase } from "@/server/local-database";
import { signed } from "@/server/payments/test-events";
import { testStripe } from "@/server/payments/test-stripe";
import { getPurchases } from "@/server/purchase-store";
import { POST as webhook } from "../webhook/route";
import { POST } from "./route";

const PUBLIC_ID = "abcdefghijklmnop";
const { services } = vi.hoisted(() => ({ services: { current: {} as Record<string, unknown> } }));
vi.mock("@/server/services", () => ({ appServices: async () => services.current }));
vi.mock("@/server/analytics", () => ({ countLater: vi.fn() }));

let local: Awaited<ReturnType<typeof createLocalDatabase>>;
let stripe: ReturnType<typeof testStripe>;
let auditId: string;

beforeEach(async () => {
  for (const level of ["log", "warn", "error"] as const) {
    vi.spyOn(console, level).mockImplementation(() => {});
  }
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
  auditId = rows[0]?.id ?? "";
  stripe = testStripe();
  services.current = { call: local.call, hashSecret: "a".repeat(32), payments: stripe.payments };
});

const confirm = (sessionId: string) =>
  POST(
    new Request("https://mentioned.test/api/stripe/confirm", {
      method: "POST",
      headers: { "content-type": "application/json", origin: "https://mentioned.test" },
      body: JSON.stringify({ sessionId }),
    }),
    { params: Promise.resolve({}) },
  );
const access = async (deviceHash: string) =>
  entitlementFor(await getPurchases(local.call, PUBLIC_ID), { deviceHash, linkPurchaseId: null });

describe("POST /api/stripe/confirm", () => {
  it("opens a paid report when the event never came, for the buyer and not for who asked", async () => {
    stripe.buy(auditId, "report");
    expect((await confirm("cs_1")).status).toBe(200);
    expect(await access("buyer")).toEqual({ report: true, tracker: false });
    expect((await access("owner")).report).toBe(false);
  });

  it("changes nothing when the event comes after all", async () => {
    const session = stripe.buy(auditId, "tracker");
    await confirm(session.id);
    await confirm(session.id);
    const { body, signature } = signed("checkout.session.completed", session);
    const request = new Request("https://mentioned.test/api/stripe/webhook", {
      method: "POST",
      headers: { "stripe-signature": signature },
      body,
    });
    expect((await webhook(request, { params: Promise.resolve({}) })).status).toBe(200);
    expect(await getPurchases(local.call, PUBLIC_ID)).toHaveLength(1);
    expect((await access("buyer")).tracker).toBe(true);
    const { rows } = await local.db.query("select from public.runs where trigger = 'full'");
    expect(rows).toHaveLength(1);
  });

  it("opens nothing for a checkout that was not paid, or that does not exist", async () => {
    stripe.buy(auditId, "report", { payment_status: "unpaid" });
    expect((await confirm("cs_1")).status).toBe(200);
    expect((await confirm("cs_invented")).status).toBe(200);
    expect((await confirm("../subscriptions/sub_1")).status).toBe(400);
    expect(await getPurchases(local.call, PUBLIC_ID)).toEqual([]);
  });

  it("stops asking Stripe after many tries from one network", async () => {
    for (let n = 0; n < 40; n += 1) expect((await confirm("cs_invented")).status).toBe(200);
    expect((await confirm("cs_invented")).status).toBe(429);
  });
});
