import Stripe from "stripe";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createStripePayments } from "./stripe";
import { signed, TEST_SECRETS } from "./test-events";

const AUDIT = "3f0c1d52-6a51-4c5e-9d3b-0a1f2b3c4d5e";

/** Answers like Stripe's API and remembers what it was asked. */
function setup(subscription: Record<string, unknown> = {}) {
  const sent: { path: string; body: URLSearchParams }[] = [];
  const fetchStub = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
    const path = new URL(String(url)).pathname;
    sent.push({ path, body: new URLSearchParams(String(init?.body ?? "")) });
    return Response.json(
      path.startsWith("/v1/subscriptions/")
        ? {
            id: "sub_1",
            object: "subscription",
            status: "active",
            items: { data: [{ current_period_end: 1_800_000_000 }] },
            ...subscription,
          }
        : path === "/v1/billing_portal/sessions"
          ? { id: "bps_1", url: "https://billing.stripe.com/p/session/1" }
          : { id: "cs_1", object: "checkout.session", url: "https://checkout.stripe.com/c/pay/cs_1" },
    );
  });
  const payments = createStripePayments(
    {
      ...TEST_SECRETS,
      prices: { report: "price_report", tracker: "price_tracker" },
      siteUrl: "https://mentioned.test",
    },
    Stripe.createFetchHttpClient(fetchStub as typeof fetch),
  );
  return { payments, sent };
}

const order = {
  auditId: AUDIT,
  publicId: "abcdefghijklmnop",
  product: "report" as const,
  deviceHash: "device-hash",
  visitId: "visit-1",
};

describe("startCheckout", () => {
  it("asks Stripe for our own price and comes back to the report", async () => {
    vi.spyOn(Date, "now").mockReturnValue(1_800_000_000_500);
    const { payments, sent } = setup();
    expect(await payments.startCheckout(order)).toBe("https://checkout.stripe.com/c/pay/cs_1");
    const body = Object.fromEntries(sent[0]?.body ?? []);
    expect(body).toMatchObject({
      mode: "payment",
      "line_items[0][price]": "price_report",
      "line_items[0][quantity]": "1",
      client_reference_id: AUDIT,
      // An hour from now, so nobody can collect payment pages and pay them all on one day.
      expires_at: "1800003600",
      "metadata[audit_id]": AUDIT,
      "metadata[product]": "report",
      "metadata[device_hash]": "device-hash",
      "metadata[visit_id]": "visit-1",
      success_url: "https://mentioned.test/r/abcdefghijklmnop?checkout=success&product=report",
      cancel_url: "https://mentioned.test/r/abcdefghijklmnop?checkout=cancelled&product=report",
    });
  });

  it("starts a subscription for the tracker", async () => {
    const { payments, sent } = setup();
    await payments.startCheckout({ ...order, product: "tracker", visitId: null });
    const body = Object.fromEntries(sent[0]?.body ?? []);
    expect(body).toMatchObject({ mode: "subscription", "line_items[0][price]": "price_tracker" });
    expect(body).not.toHaveProperty("metadata[visit_id]");
  });
});

describe("openBilling", () => {
  it("opens the billing page of this customer and comes back to the report", async () => {
    const { payments, sent } = setup();
    expect(await payments.openBilling({ customerId: "cus_1", publicId: order.publicId })).toBe(
      "https://billing.stripe.com/p/session/1",
    );
    expect(sent[0]?.path).toBe("/v1/billing_portal/sessions");
    expect(Object.fromEntries(sent[0]?.body ?? [])).toEqual({
      customer: "cus_1",
      return_url: "https://mentioned.test/r/abcdefghijklmnop#count",
    });
  });
});

describe("readChange", () => {
  const session = {
    id: "cs_1",
    object: "checkout.session",
    mode: "payment",
    payment_status: "paid",
    customer: "cus_1",
    customer_details: { email: "buyer@example.com" },
    subscription: null,
    metadata: { audit_id: AUDIT, product: "report", device_hash: "device-hash", visit_id: "visit-1" },
  };
  let payments: ReturnType<typeof setup>["payments"];
  beforeEach(() => {
    payments = setup().payments;
  });

  const read = (type: string, object: unknown, using = payments) => {
    const { body, signature } = signed(type, object);
    return using.readChange(body, signature);
  };

  it("reads a paid checkout", async () => {
    expect(await read("checkout.session.completed", session)).toMatchObject({
      kind: "purchase",
      eventType: "checkout.session.completed",
      auditId: AUDIT,
      product: "report",
      deviceHash: "device-hash",
      email: "buyer@example.com",
      sessionId: "cs_1",
      customerId: "cus_1",
      subscriptionId: null,
      status: "paid",
      periodEnd: null,
      visitId: "visit-1",
    });
  });

  it("grants nothing while the money has not arrived", async () => {
    expect(await read("checkout.session.completed", { ...session, payment_status: "unpaid" })).toBeNull();
  });

  it("grants when slow money arrives", async () => {
    expect(await read("checkout.session.async_payment_succeeded", session)).toMatchObject({
      kind: "purchase",
      status: "paid",
    });
  });

  it("ignores a checkout that is not ours and events we do not use", async () => {
    expect(await read("checkout.session.completed", { ...session, metadata: {} })).toBeNull();
    expect(await read("payment_intent.created", { id: "pi_1" })).toBeNull();
  });

  it.each([
    ["active", "active"],
    ["trialing", "active"],
    ["past_due", "past_due"],
    ["unpaid", "canceled"],
    ["canceled", "canceled"],
    ["incomplete", "canceled"],
    ["paused", "canceled"],
  ])("takes the subscription as Stripe has it now: %s is %s", async (now, status) => {
    const { payments: late } = setup({ status: now });
    // The event says active, but it may have arrived late. What Stripe says now wins.
    const change = await read("customer.subscription.updated", { id: "sub_1", status: "active" }, late);
    expect(change).toMatchObject({
      kind: "subscription",
      subscriptionId: "sub_1",
      status,
      periodEnd: "2027-01-15T08:00:00.000Z",
    });
  });

  it.each([
    // What the billing page sends for a subscription made today, seen on 14 December 2026.
    ["cancel_at", { cancel_at: 1_800_000_000, cancel_at_period_end: false }, "2027-01-15T08:00:00.000Z"],
    ["the end of the period", { cancel_at: null, cancel_at_period_end: true }, "2027-01-15T08:00:00.000Z"],
    ["nothing", { cancel_at: null, cancel_at_period_end: false }, null],
  ])("knows when a cancelled subscription ends from %s", async (_, now, endsAt) => {
    const { payments: cancelled } = setup(now);
    const change = await read("customer.subscription.updated", { id: "sub_1" }, cancelled);
    expect(change).toMatchObject({ status: "active", endsAt });
  });

  it("finds the subscription of an invoice, and skips an invoice without one", async () => {
    const invoice = { id: "in_1", parent: { subscription_details: { subscription: "sub_1" } } };
    expect(await read("invoice.paid", invoice)).toMatchObject({ subscriptionId: "sub_1" });
    expect(await read("invoice.paid", { id: "in_2", parent: null })).toBeNull();
  });

  it("refuses a body that was changed, a wrong secret and a missing signature", async () => {
    const { body, signature } = signed("checkout.session.completed", session);
    const refused = { code: "payment_unverified", status: 400 };
    await expect(payments.readChange(body.replace("paid", "free"), signature)).rejects.toMatchObject(refused);
    await expect(payments.readChange(body, null)).rejects.toMatchObject(refused);
    const other = signed("checkout.session.completed", session, "whsec_" + "other");
    await expect(payments.readChange(other.body, other.signature)).rejects.toMatchObject(refused);
  });
});
