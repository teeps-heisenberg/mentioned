import { entitlementFor } from "@/lib/entitlement-rules";
import { getPurchases } from "@/server/purchase-store";
import { route } from "@/server/route";
import { appServices } from "@/server/services";
import { identify } from "@/server/visitor";
import { reportParams } from "../../shared";

/** What this visitor has paid for. The page asks after coming back from the payment page. */
export const GET = route({ params: reportParams }, async ({ request, params: { publicId } }) => {
  const { call, hashSecret } = await appServices();
  const { deviceHash } = identify(request, hashSecret);
  const purchases = await getPurchases(call, publicId);
  return Response.json(entitlementFor(purchases, { deviceHash, linkPurchaseId: null }), {
    headers: { "cache-control": "no-store" },
  });
});
