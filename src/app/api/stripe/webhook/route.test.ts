import { beforeEach, describe, expect, it, vi } from "vitest";
import { entitlementFor } from "@/lib/entitlement-rules";
import type { CallFunction } from "@/server/database";
import { createLocalDatabase } from "@/server/local-database";
import { signed } from "@/server/payments/test-events";
import { testStripe } from "@/server/payments/test-stripe";
import { getPurchases } from "@/server/purchase-store";
import { POST } from "./route";

const PUBLIC_ID = "abcdefghijklmnop";
const { services, counted } = vi.hoisted(() => ({
  services: { current: {} as Record<string, unknown> },
  counted: vi.fn(),
}));
vi.mock("@/server/services", () => ({ appServices: async () => services.current }));
vi.mock("@/server/analytics", () => ({ countLater: counted }));

let call: CallFunction;
let auditId: string;
let stripe: ReturnType<typeof testStripe>;

beforeEach(async () => {
  counted.mockClear();
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "log").mockImplementation(() => {});
  const local = await createLocalDatabase();
  call = local.call;
  await call("create_audit", {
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
  const found = await local.db.query<{ id: string }>("select id from public.audits");
  auditId = found.rows[0]!.id;
  stripe = testStripe();
  services.current = { call, payments: stripe.payments };
});

const send = ({ body, signature }: { body: string; signature: string }) =>
  POST(
    new Request("https://mentioned.test/api/stripe/webhook", {
      method: "POST",
      headers: { "stripe-signature": signature },
      body,
    }),
    { params: Promise.resolve({}) },
  );

const paid = (more: { payment_status?: string } = {}) => stripe.buy(auditId, "report", more);

async function access(deviceHash: string) {
  return entitlementFor(await getPurchases(call, PUBLIC_ID), { deviceHash, linkPurchaseId: null });
}

describe("POST /api/stripe/webhook", () => {
  it("opens the report for the buyer and nobody else", async () => {
    const response = await send(signed("checkout.session.completed", paid()));
    expect(response.status).toBe(200);
    expect(await access("buyer")).toEqual({ report: true, tracker: false });
    expect(await access("owner")).toEqual({ report: false, tracker: false });
  });

  it("applies and counts the same event once", async () => {
    const event = signed("checkout.session.completed", paid());
    expect((await send(event)).status).toBe(200);
    expect((await send(event)).status).toBe(200);
    expect(await getPurchases(call, PUBLIC_ID)).toHaveLength(1);
    expect(counted).toHaveBeenCalledTimes(1);
    expect(counted).toHaveBeenCalledWith("visit-1", "payment_succeeded", { product: "report" });
  });

  it("refuses a bad signature and grants nothing", async () => {
    const { body } = signed("checkout.session.completed", paid());
    const response = await send({ body, signature: "t=1,v1=00" });
    expect(response.status).toBe(400);
    expect(await getPurchases(call, PUBLIC_ID)).toEqual([]);
  });

  it("grants nothing for an unpaid checkout", async () => {
    const event = signed("checkout.session.completed", paid({ payment_status: "unpaid" }));
    expect((await send(event)).status).toBe(200);
    expect(await getPurchases(call, PUBLIC_ID)).toEqual([]);
  });

  it("takes the tracker away when the subscription ends", async () => {
    const start = stripe.buy(auditId, "tracker");
    await send(signed("checkout.session.completed", start));
    expect(await access("buyer")).toEqual({ report: true, tracker: true });
    stripe.subscriptions.set("sub_1", { status: "canceled" });
    await send(signed("customer.subscription.deleted", { id: "sub_1", status: "canceled" }));
    expect(await access("buyer")).toEqual({ report: false, tracker: false });
  });

  it("does not bring a canceled subscription back when an old event arrives late", async () => {
    const start = stripe.buy(auditId, "tracker");
    await send(signed("checkout.session.completed", start));
    stripe.subscriptions.set("sub_1", { status: "canceled" });
    await send(signed("customer.subscription.deleted", { id: "sub_1", status: "canceled" }));
    await send(signed("customer.subscription.updated", { id: "sub_1", status: "active" }));
    expect((await access("buyer")).tracker).toBe(false);
  });

  it("closes the report when the buyer got all the money back, and lets them buy it again", async () => {
    const session = paid();
    await send(signed("checkout.session.completed", session));
    await send(signed("charge.refunded", { payment_intent: session.payment_intent }));
    expect((await access("buyer")).report).toBe(true);

    stripe.refunded.add("pi_1");
    await send(signed("charge.refunded", { payment_intent: session.payment_intent }));
    expect((await access("buyer")).report).toBe(false);
    // The first event once more, as Stripe may do for days, does not open it again.
    await send(signed("checkout.session.completed", session));
    expect((await access("buyer")).report).toBe(false);
    expect(counted).toHaveBeenCalledTimes(1);

    await send(signed("checkout.session.completed", paid()));
    expect((await access("buyer")).report).toBe(true);
  });

  it("answers with an error when Stripe cannot be asked, so the event comes again", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const session = paid();
    stripe.state.isDown = true;
    const event = signed("checkout.session.completed", session);
    expect((await send(event)).status).toBe(500);
    stripe.state.isDown = false;
    expect((await send(event)).status).toBe(200);
    expect((await access("buyer")).report).toBe(true);
  });

  it("does not ask Stripe to try again for a subscription we do not know", async () => {
    stripe.subscriptions.set("sub_9", { status: "active" });
    const response = await send(signed("invoice.paid", { parent: { subscription_details: { subscription: "sub_9" } } }));
    expect(response.status).toBe(200);
  });
});
