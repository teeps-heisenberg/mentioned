import { z } from "zod";
import { AppError } from "@/server/errors";
import { saveMessage } from "@/server/messages";
import { route } from "@/server/route";
import { appServices } from "@/server/services";
import { identify } from "@/server/visitor";
import { reportParams } from "../audits/shared";

const body = z.object({
  email: z.email().max(254),
  message: z.string().trim().min(1).max(4_000),
  report: reportParams.shape.publicId.nullish(),
});

/** Keeps a message for the owner, who reads it on the costs page and answers by email. */
export const POST = route({ body }, async ({ request, body }) => {
  const { call, hashSecret } = await appServices();
  const { ipHash } = identify(request, hashSecret);
  const result = await saveMessage(call, { ...body, ipHash, report: body.report ?? null });
  if (result === "rate_limited") {
    throw new AppError(
      "rate_limited",
      "We already have five messages from you today, and we will read them. You can write again after midnight UTC.",
    );
  }
  return Response.json({ ok: true }, { status: 201 });
});
