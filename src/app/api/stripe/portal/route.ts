import { ownSubscription } from "@/lib/entitlement-rules";
import { viewerOf } from "@/server/access";
import { AppError } from "@/server/errors";
import { getPurchases } from "@/server/purchase-store";
import { route } from "@/server/route";
import { appServices } from "@/server/services";
import { reportParams } from "../../audits/shared";

/** Sends a subscriber to Stripe to change their card or cancel. Only from the device that paid. */
export const POST = route({ body: reportParams }, async ({ request, body: { publicId } }) => {
  const { call, hashSecret, payments } = await appServices();
  const viewer = viewerOf(request.headers.get("cookie"), publicId, hashSecret);
  const customerId = ownSubscription(await getPurchases(call, publicId), viewer)?.customerId;
  if (!customerId) {
    throw new AppError(
      "not_entitled",
      "Open this page on the device you paid with to manage your subscription.",
    );
  }
  return Response.json({ url: await payments.openBilling({ customerId, publicId }) });
});
