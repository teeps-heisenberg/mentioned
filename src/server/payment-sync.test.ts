import { beforeEach, describe, expect, it, vi } from "vitest";
import { createLocalDatabase } from "./local-database";
import { syncPayments } from "./payment-sync";
import { testStripe } from "./payments/test-stripe";
import { applyChange, getPurchases } from "./purchase-store";

const PUBLIC_ID = "abcdefghijklmnop";
const DAY = 86_400;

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
});

/** The purchase as it is when its event arrived. */
async function received(sessionId: string) {
  const purchase = await stripe.payments.readPurchase(sessionId);
  if (!purchase) throw new Error("Not paid");
  await applyChange(local.call, { ...purchase, eventId: `evt_${sessionId}`, eventType: "test" });
}
const sync = (stopAfterMs?: number) =>
  syncPayments({ call: local.call, payments: stripe.payments }, { stopAfterMs });
const purchases = () => getPurchases(local.call, PUBLIC_ID);

describe("syncPayments", () => {
  it("changes nothing when both sides agree", async () => {
    await received(stripe.buy(auditId, "report").id);
    await received(stripe.buy(auditId, "tracker").id);
    const before = await purchases();
    expect(await sync()).toBe(0);
    expect(await purchases()).toEqual(before);
  });

  it("finds a payment that we were never told about, and starts its report", async () => {
    stripe.buy(auditId, "report");
    expect(await sync()).toBe(1);
    expect(await purchases()).toMatchObject([{ product: "report", status: "paid", deviceHash: "buyer" }]);
    const { rows } = await local.db.query("select from public.runs where trigger = 'full'");
    expect(rows).toHaveLength(1);
  });

  it("takes back what ended or was refunded without us hearing of it", async () => {
    await received(stripe.buy(auditId, "report").id);
    await received(stripe.buy(auditId, "tracker").id);
    stripe.refunded.add("pi_1");
    stripe.subscriptions.set("sub_2", { status: "canceled" });
    expect(await sync()).toBe(2);
    expect((await purchases()).map(({ status }) => status)).toEqual(["canceled", "canceled"]);
  });

  it("checks a tracker however long ago it was bought", async () => {
    const old = Math.floor(Date.now() / 1_000) - 200 * DAY;
    await received(stripe.buy(auditId, "tracker", { created: old }).id);
    await local.db.exec("update public.purchases set created_at = now() - interval '200 days'");
    stripe.subscriptions.set("sub_1", { status: "past_due" });
    expect(await sync()).toBe(1);
    expect(await purchases()).toMatchObject([{ status: "past_due" }]);
  });

  it("stores the last day of a tracker that was cancelled, and repairs a wrong record", async () => {
    await received(stripe.buy(auditId, "tracker").id);
    await local.db.exec("update public.purchases set status = 'canceled'");
    stripe.subscriptions.set("sub_1", { status: "active", cancel_at: 1_800_000_000 });
    expect(await sync()).toBe(1);
    const [tracker] = await purchases();
    expect(tracker?.status).toBe("active");
    expect(new Date(tracker?.endsAt ?? "").getTime()).toBe(1_800_000_000_000);
    expect(await sync()).toBe(0);
  });

  it("leaves everything as it is when Stripe does not answer", async () => {
    await received(stripe.buy(auditId, "tracker").id);
    stripe.state.isDown = true;
    expect(await sync()).toBe(0);
    expect(await purchases()).toMatchObject([{ status: "active" }]);
  });

  it("goes on after a purchase of a report that is not in this database", async () => {
    stripe.buy(crypto.randomUUID(), "report");
    stripe.buy(auditId, "report");
    expect(await sync()).toBe(1);
    expect(await purchases()).toHaveLength(1);
  });

  it("does not bring in something that was bought and refunded before we knew", async () => {
    stripe.buy(auditId, "report");
    stripe.refunded.add("pi_1");
    expect(await sync()).toBe(0);
    expect(await purchases()).toEqual([]);
  });

  it("stops when its time is over, because the checks still have to run", async () => {
    stripe.buy(auditId, "report");
    expect(await sync(-1)).toBe(0);
  });
});
