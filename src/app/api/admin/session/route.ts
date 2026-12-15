import { z } from "zod";
import { adminCookie, endedAdminCookie, same } from "@/server/admin";
import { AppError } from "@/server/errors";
import { route } from "@/server/route";
import { appServices } from "@/server/services";
import { identify } from "@/server/visitor";

const TRIES_PER_DAY = 10;

const body = z.object({ token: z.string().max(500) });

/** Signs the owner in to the costs page. Without ADMIN_TOKEN there is no such page. */
export const POST = route({ body }, async ({ request, body }) => {
  const { call, hashSecret, adminToken } = await appServices();
  if (!adminToken) throw new AppError("not_found", "There is nothing here.");

  const { ipHash } = identify(request, hashSecret);
  // Counted before the word is looked at, so guessing at the same moment does not get around it.
  const allowed = await call("hit_rate_limit", { p_key: `admin:${ipHash}`, p_max: TRIES_PER_DAY });
  if (allowed !== true) {
    throw new AppError("rate_limited", "Too many tries today. Try again after midnight UTC.");
  }
  if (!same(body.token, adminToken)) {
    throw new AppError("unauthorized", "That is not the right word. It is the value of ADMIN_TOKEN.");
  }
  return Response.json({ ok: true }, { headers: { "set-cookie": adminCookie(adminToken, hashSecret) } });
});

export const DELETE = route({}, async () =>
  Response.json({ ok: true }, { headers: { "set-cookie": endedAdminCookie() } }),
);
