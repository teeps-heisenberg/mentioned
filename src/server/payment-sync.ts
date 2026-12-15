import "server-only";
import type { CallFunction } from "./database";
import { logger } from "./logger";
import type { PaymentChange, Payments, PurchaseNow, SubscriptionNow } from "./payments/types";
import { applyChange, getPaymentRecords } from "./purchase-store";

/** Longer than we promise to refund, and than Stripe keeps trying to reach us. */
const LOOK_BACK_MS = 30 * 86_400_000;
/** Leaves the rest of the daily call for the checks. */
const STOP_AFTER_MS = 30_000;

/**
 * Compares our records with Stripe and corrects ours, for when an event never reached us. Comes
 * back with how many were wrong. Never throws, and changes nothing that Stripe did not answer for.
 */
export async function syncPayments(
  { call, payments }: { call: CallFunction; payments: Payments },
  { stopAfterMs = STOP_AFTER_MS }: { stopAfterMs?: number } = {},
): Promise<number> {
  const started = performance.now();
  const outOfTime = () => performance.now() - started > stopAfterMs;
  const since = new Date(Date.now() - LOOK_BACK_MS);
  const today = new Date().toISOString().slice(0, 10);
  let corrected = 0;

  async function correct(id: string, now: PurchaseNow | SubscriptionNow) {
    const change: PaymentChange = { eventId: `sync:${today}:${id}`, eventType: "sync", ...now };
    const result = await applyChange(call, change);
    if (result === "applied") corrected += 1;
    logger.warn("payment_corrected", {
      payment: { type: now.kind, status: now.status, result },
    });
  }
  /** One that cannot be compared must not stop the others. */
  async function attempt(work: () => Promise<void>) {
    if (outOfTime()) return;
    try {
      await work();
    } catch (error) {
      logger.error("payment_not_compared", { error });
    }
  }

  await attempt(async () => {
    const records = await getPaymentRecords(call, since);
    const ours = new Map(records.map((record) => [record.sessionId, record]));

    await attempt(async () => {
      for await (const purchase of payments.purchasesSince(since)) {
        if (outOfTime()) return;
        const known = ours.get(purchase.sessionId);
        // Trackers that we know are compared below, with their last day.
        if (known ? known.subscriptionId : purchase.status === "canceled") continue;
        if (known?.status === purchase.status) continue;
        await attempt(() => correct(purchase.sessionId, purchase));
      }
    });

    for (const { subscriptionId, status, endsAt } of records) {
      if (!subscriptionId) continue;
      await attempt(async () => {
        const now = await payments.readSubscription(subscriptionId);
        if (now.status === status && sameMoment(now.endsAt, endsAt)) return;
        await correct(subscriptionId, now);
      });
    }
  });
  return corrected;
}

const sameMoment = (a: string | null, b: string | null) =>
  a === null || b === null ? a === b : Date.parse(a) === Date.parse(b);
