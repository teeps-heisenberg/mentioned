import { z } from "zod";
import { AppError } from "@/server/errors";
import { logger } from "@/server/logger";
import { applyChange } from "@/server/purchase-store";
import { route } from "@/server/route";
import { appServices } from "@/server/services";
import { identify } from "@/server/visitor";

const PER_DAY = 40;

const body = z.object({ sessionId: z.string().regex(/^cs_\w{1,200}$/) });

/**
 * For a buyer who is back before Stripe's event is. The page only says which checkout to look at.
 * Stripe says whether it was paid, for which report and by which device, so asking about somebody
 * else's checkout opens nothing for the one who asks.
 */
export const POST = route({ body }, async ({ request, requestId, body: { sessionId } }) => {
  const { call, hashSecret, payments } = await appServices();
  const { ipHash } = identify(request, hashSecret);
  const allowed = await call("hit_rate_limit", { p_key: `confirm:${ipHash}`, p_max: PER_DAY });
  if (allowed !== true) {
    throw new AppError("rate_limited", "Please wait. Your payment opens the report by itself.");
  }

  const purchase = await payments.readPurchase(sessionId);
  if (purchase) {
    const eventType = "return";
    const result = await applyChange(call, {
      eventId: `${eventType}:${sessionId}`,
      eventType,
      ...purchase,
    });
    logger.info("payment_event", {
      requestId,
      payment: { type: eventType, status: purchase.status, result },
    });
  }
  return Response.json({ ok: true });
});
