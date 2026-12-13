import { accessTo, viewerOf } from "@/server/access";
import { route } from "@/server/route";
import { appServices } from "@/server/services";
import { reportParams } from "../../shared";

/** What this visitor has paid for. The page asks after coming back from the payment page. */
export const GET = route({ params: reportParams }, async ({ request, params: { publicId } }) => {
  const { call, hashSecret } = await appServices();
  const viewer = viewerOf(request.headers.get("cookie"), publicId, hashSecret);
  return Response.json(await accessTo(call, publicId, viewer, hashSecret), {
    headers: { "cache-control": "no-store" },
  });
});
