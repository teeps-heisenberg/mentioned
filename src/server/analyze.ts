import "server-only";
import { z } from "zod";
import { analyzeMentions, type MentionResult } from "@/lib/mention";
import { callModel } from "./providers/call";
import type { StructuredModel } from "./providers/types";

const INSTRUCTIONS = `List every business, product or brand that this answer suggests to the reader as an option, in the order they first appear.
Copy each name as it is written in the answer, but give the business or product and not one of its plans: "Calendly", not "Calendly Free".
If a business is given with an old and a new name, list it once, under the new one.
Leave out review sites, publications and marketplaces that are only quoted as a source, and anything the answer tells the reader to avoid.
If it suggests none, return an empty list.`;

const replySchema = z.object({ businesses: z.array(z.string()) });

/**
 * Reads one answer. The model only lists names; whether the business is mentioned, and where, is
 * decided by plain text matching, so the verdict can always be checked against the answer.
 */
export async function analyzeAnswer(
  text: string,
  names: readonly string[],
  reader: StructuredModel,
): Promise<MentionResult & { costUsd: number }> {
  const { data, costUsd } = await callModel((options) =>
    reader.extract(
      { name: "businesses", instructions: INSTRUCTIONS, data: text, schema: replySchema },
      options,
    ),
  );
  return { ...analyzeMentions(text, names, data.businesses), costUsd };
}
