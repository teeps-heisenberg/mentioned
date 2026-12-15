import { beforeEach, describe, expect, it, vi } from "vitest";
import { signed } from "./test-events";
import { testStripe } from "./test-stripe";

const AUDIT = "3f0c1d52-6a51-4c5e-9d3b-0a1f2b3c4d5e";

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
    const { payments, sent } = testStripe();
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
      success_url: "https://mentioned.test/r/abcdefghijklmnop?checkout=success&product=report&session_id={CHECKOUT_SESSION_ID}",
      cancel_url: "https://mentioned.test/r/abcdefghijklmnop?checkout=cancelled&product=report",
    });
  });

  it("starts a subscription for the tracker", async () => {
    const { payments, sent } = testStripe();
    await payments.startCheckout({ ...order, product: "tracker", visitId: null });
    const body = Object.fromEntries(sent[0]?.body ?? []);
    expect(body).toMatchObject({ mode: "subscription", "line_items[0][price]": "price_tracker" });
    expect(body).not.toHaveProperty("metadata[visit_id]");
  });
});

describe("openBilling", () => {
  it("opens the billing page of this customer and comes back to the report", async () => {
    const { payments, sent } = testStripe();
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
  let stripe: ReturnType<typeof testStripe>;
  beforeEach(() => {
    stripe = testStripe();
  });
  const read = (type: string, object: unknown) => {
    const { body, signature } = signed(type, object);
    return stripe.payments.readChange(body, signature);
  };

  it("reads a paid checkout", async () => {
    expect(await read("checkout.session.completed", stripe.buy(AUDIT, "report"))).toMatchObject({
      kind: "purchase",
      eventType: "checkout.session.completed",
      auditId: AUDIT,
      product: "report",
      deviceHash: "buyer",
      email: "buyer@example.com",
      sessionId: "cs_1",
      customerId: "cus_1",
      subscriptionId: null,
      status: "paid",
      periodEnd: null,
      visitId: "visit-1",
    });
  });

  it("believes what Stripe says now, not what the event says", async () => {
    const session = stripe.buy(AUDIT, "report", { payment_status: "unpaid" });
    const event = { ...session, payment_status: "paid" };
    expect(await read("checkout.session.completed", event)).toBeNull();
    session.payment_status = "paid";
    expect(await read("checkout.session.async_payment_succeeded", event)).toMatchObject({
      status: "paid",
    });
  });

  it("ignores a checkout that is not ours and events we do not use", async () => {
    const foreign = stripe.buy(AUDIT, "report", { metadata: {} });
    expect(await read("checkout.session.completed", foreign)).toBeNull();
    expect(await read("payment_intent.created", { id: "pi_1" })).toBeNull();
    expect(stripe.sent).toEqual([]);
  });

  it("takes a report back when all the money was given back, and not for a part of it", async () => {
    const { payment_intent } = stripe.buy(AUDIT, "report");
    const charge = { id: "ch_1", payment_intent };
    expect(await read("charge.refunded", charge)).toMatchObject({ sessionId: "cs_1", status: "paid" });
    stripe.refunded.add("pi_1");
    expect(await read("charge.refunded", charge)).toMatchObject({
      kind: "purchase",
      sessionId: "cs_1",
      status: "canceled",
    });
  });

  it("ignores a refund of something that was not bought here", async () => {
    expect(await read("charge.refunded", { id: "ch_9", payment_intent: "pi_9" })).toBeNull();
    expect(await read("charge.refunded", { id: "ch_9", payment_intent: null })).toBeNull();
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
    stripe.subscriptions.set("sub_1", { status: now });
    // The event says active, but it may have arrived late. What Stripe says now wins.
    expect(await read("customer.subscription.updated", { id: "sub_1", status: "active" })).toMatchObject({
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
    stripe.subscriptions.set("sub_1", { status: "active", ...now });
    expect(await read("customer.subscription.updated", { id: "sub_1" })).toMatchObject({
      status: "active",
      endsAt,
    });
  });

  it("finds the subscription of an invoice, and skips an invoice without one", async () => {
    stripe.subscriptions.set("sub_1", { status: "active" });
    const invoice = { id: "in_1", parent: { subscription_details: { subscription: "sub_1" } } };
    expect(await read("invoice.paid", invoice)).toMatchObject({ subscriptionId: "sub_1" });
    expect(await read("invoice.paid", { id: "in_2", parent: null })).toBeNull();
  });

  it("refuses a body that was changed, a wrong secret and a missing signature", async () => {
    const session = stripe.buy(AUDIT, "report");
    const { body, signature } = signed("checkout.session.completed", session);
    const refused = { code: "payment_unverified", status: 400 };
    const { payments } = stripe;
    await expect(payments.readChange(body.replace("paid", "free"), signature)).rejects.toMatchObject(refused);
    await expect(payments.readChange(body, null)).rejects.toMatchObject(refused);
    const other = signed("checkout.session.completed", session, "whsec_" + "other");
    await expect(payments.readChange(other.body, other.signature)).rejects.toMatchObject(refused);
    expect(stripe.sent).toEqual([]);
  });
});

describe("readPurchase", () => {
  it("knows a paid checkout, and nothing about an open or an invented one", async () => {
    const stripe = testStripe();
    stripe.buy(AUDIT, "report");
    stripe.buy(AUDIT, "tracker");
    stripe.buy(AUDIT, "report", { payment_status: "unpaid" });
    expect(await stripe.payments.readPurchase("cs_1")).toMatchObject({ status: "paid", product: "report" });
    expect(await stripe.payments.readPurchase("cs_2")).toMatchObject({
      status: "active",
      product: "tracker",
      subscriptionId: "sub_2",
    });
    expect(await stripe.payments.readPurchase("cs_3")).toBeNull();
    expect(await stripe.payments.readPurchase("cs_invented")).toBeNull();
  });
});
