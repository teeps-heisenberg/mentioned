import { keyCookie, readKey } from "@/server/access";
import { route } from "@/server/route";
import { appServices } from "@/server/services";
import { reportParams } from "../../../api/audits/shared";

/**
 * Opens a buyer's private link on this device. The key moves into a cookie and out of the address,
 * so copying the address afterwards shares the free report and not the paid one.
 */
export const GET = route({ params: reportParams }, async ({ request, params: { publicId } }) => {
  const { hashSecret } = await appServices();
  const key = new URL(request.url).searchParams.get("key");
  const headers = new Headers({ location: `/r/${publicId}`, "cache-control": "no-store" });
  if (key && readKey(key, hashSecret)) headers.set("set-cookie", keyCookie(publicId, key));
  return new Response(null, { status: 303, headers });
});
