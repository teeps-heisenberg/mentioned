import type { Product } from "@/lib/entitlement-rules";

export type Order = {
  auditId: string;
  publicId: string;
  product: Product;
  deviceHash: string;
  /** Joins the payment to the visit in our analytics. */
  visitId: string | null;
};

type FromEvent = { eventId: string; eventType: string; periodEnd: string | null };

/** What a verified payment event means for us. */
export type PaymentChange =
  | (FromEvent & {
      kind: "purchase";
      auditId: string;
      product: Product;
      deviceHash: string | null;
      email: string | null;
      sessionId: string;
      customerId: string | null;
      subscriptionId: string | null;
      status: "paid" | SubscriptionStatus;
      visitId: string | null;
    })
  | (FromEvent & {
      kind: "subscription";
      subscriptionId: string;
      status: SubscriptionStatus;
      /** Set when it was cancelled and runs until the month that was paid for is over. */
      endsAt: string | null;
    });

export type SubscriptionStatus = "active" | "past_due" | "canceled";

export type Payments = {
  /** Comes back with the address of the payment page. */
  startCheckout(order: Order): Promise<string>;
  /** Comes back with the address where a subscriber changes their card or cancels. */
  openBilling(subscriber: { customerId: string; publicId: string }): Promise<string>;
  /** Checks the signature first. Null means the event is genuine and changes nothing here. */
  readChange(body: string, signature: string | null): Promise<PaymentChange | null>;
};
