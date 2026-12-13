import { countLater } from "@/server/analytics";
import { logger } from "@/server/logger";
import { applyChange } from "@/server/purchase-store";
import { route } from "@/server/route";
import { appServices } from "@/server/services";

/**
 * The only place that gives or takes away paid access. Stripe proves itself with a signature
 * over the exact bytes it sent, so the body is read as text. Anything but a 2xx makes Stripe
 * send the event again, which is what we want when our database is down.
 */
export const POST = route({ checkOrigin: false }, async ({ request, requestId }) => {
  const { call, payments } = await appServices();
  const change = await payments.readChange(
    await request.text(),
    request.headers.get("stripe-signature"),
  );
  if (change) {
    const result = await applyChange(call, change);
    logger.info("payment_event", {
      requestId,
      payment: { type: change.eventType, status: change.status, result },
    });
    if (result === "applied" && change.kind === "purchase") {
      countLater(change.visitId, "payment_succeeded", { product: change.product });
      if (change.product === "tracker") countLater(change.visitId, "tracker_enabled", {});
    }
  }
  return Response.json({ received: true });
});
