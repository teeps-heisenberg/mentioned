import "server-only";
import { z } from "zod";
import type { CallFunction } from "./database";
import type { PaymentChange } from "./payments/types";

const purchasesSchema = z.array(
  z.object({
    id: z.uuid(),
    product: z.enum(["report", "tracker"]),
    status: z.enum(["paid", "active", "past_due", "canceled"]),
    deviceHash: z.string().nullable(),
    customerId: z.string().nullable(),
    endsAt: z.string().nullable(),
  }),
);

/** A purchase, and whose it is at Stripe. For the server only. */
export type StoredPurchase = z.infer<typeof purchasesSchema>[number];

export async function getPurchases(call: CallFunction, publicId: string): Promise<StoredPurchase[]> {
  return purchasesSchema.parse(await call("get_purchases", { p_public_id: publicId }));
}

/**
 * Stores what a verified event means. The event and its effect are saved together, so an event
 * that comes twice answers "duplicate" and changes nothing.
 */
export async function applyChange(call: CallFunction, change: PaymentChange) {
  const event = { p_event_id: change.eventId, p_event_type: change.eventType };
  const now = { p_status: change.status, p_period_end: change.periodEnd };
  const result =
    change.kind === "subscription"
      ? await call("update_subscription", {
          ...event,
          ...now,
          p_subscription_id: change.subscriptionId,
          p_ends_at: change.endsAt,
        })
      : await call("record_purchase", {
          ...event,
          ...now,
          p_audit_id: change.auditId,
          p_product: change.product,
          p_device_hash: change.deviceHash,
          p_email: change.email,
          p_session_id: change.sessionId,
          p_customer_id: change.customerId,
          p_subscription_id: change.subscriptionId,
        });
  return z.enum(["applied", "duplicate", "unknown_subscription"]).parse(result);
}
