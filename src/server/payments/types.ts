import type { Product } from "@/lib/entitlement-rules";

export type Order = {
  auditId: string;
  publicId: string;
  product: Product;
  deviceHash: string;
  /** Joins the payment to the visit in our analytics. */
  visitId: string | null;
};

/** A finished checkout as Stripe has it now. A report that was refunded in full is "canceled". */
export type PurchaseNow = {
  kind: "purchase";
  auditId: string;
  product: Product;
  deviceHash: string | null;
  email: string | null;
  sessionId: string;
  customerId: string | null;
  subscriptionId: string | null;
  status: "paid" | SubscriptionStatus;
  periodEnd: string | null;
  visitId: string | null;
};

/** A subscription as Stripe has it now. */
export type SubscriptionNow = {
  kind: "subscription";
  subscriptionId: string;
  status: SubscriptionStatus;
  periodEnd: string | null;
  /** Set when it was cancelled and runs until the month that was paid for is over. */
  endsAt: string | null;
};

/** Something to store, and what told us to look. The same `eventId` is stored once. */
export type PaymentChange = { eventId: string; eventType: string } & (PurchaseNow | SubscriptionNow);

export type SubscriptionStatus = "active" | "past_due" | "canceled";

export type Payments = {
  /** Comes back with the address of the payment page. */
  startCheckout(order: Order): Promise<string>;
  /** Comes back with the address where a subscriber changes their card or cancels. */
  openBilling(subscriber: { customerId: string; publicId: string }): Promise<string>;
  /** Checks the signature first. Null means the event is genuine and changes nothing here. */
  readChange(body: string, signature: string | null): Promise<PaymentChange | null>;
  /** Asks about one checkout. Null means it is not paid, or not one of ours. */
  readPurchase(sessionId: string): Promise<PurchaseNow | null>;
  /** Every paid checkout of ours that was started after this moment. */
  purchasesSince(since: Date): AsyncIterable<PurchaseNow>;
  readSubscription(subscriptionId: string): Promise<SubscriptionNow>;
};
