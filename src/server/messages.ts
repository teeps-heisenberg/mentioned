import "server-only";
import { z } from "zod";
import type { CallFunction } from "./database";

const LATEST = 50;
const PER_DAY = 5;

const messagesSchema = z.array(
  z.object({
    id: z.uuid(),
    email: z.string(),
    message: z.string(),
    report: z.string().nullable(),
    createdAt: z.string(),
  }),
);

export type Message = z.infer<typeof messagesSchema>[number];

export async function saveMessage(
  call: CallFunction,
  message: { ipHash: string; email: string; message: string; report: string | null },
) {
  return z.enum(["saved", "rate_limited"]).parse(
    await call("save_message", {
      p_ip_hash: message.ipHash,
      p_email: message.email,
      p_message: message.message,
      p_report: message.report,
      p_per_day: PER_DAY,
    }),
  );
}

/** For the owner only. */
export async function getMessages(call: CallFunction): Promise<Message[]> {
  return messagesSchema.parse(await call("get_messages", { p_limit: LATEST }));
}
