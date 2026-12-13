import "server-only";
import { z } from "zod";
import { brandVariants } from "@/lib/brand";
import { findMentions } from "@/lib/mention";
import type { Profile } from "@/lib/profile";
import { callModel } from "./providers/call";
import { ProviderError, type StructuredModel } from "./providers/types";

export type QuestionKind = "best_for" | "comparison" | "alternatives" | "local";
export type Question = { text: string; kind: QuestionKind };

type Business = { profile: Profile; domain: string | null };

const MIN_LENGTH = 15;
const MAX_LENGTH = 160;
/** Asked for on top, so a few bad questions do not cost a second call. */
const spareFor = (count: number) => Math.max(3, Math.ceil(count / 3));

const replySchema = z.object({
  questions: z.array(
    z.object({
      text: z.string(),
      kind: z.enum(["best_for", "comparison", "alternatives", "local"]),
    }),
  ),
});

function instructions(count: number, isLocal: boolean): string {
  return `Write ${count} different questions that a buyer would type into an AI assistant when they need what this business sells and have not chosen anyone yet. Each one must be a question whose natural answer names specific businesses or products.
- best_for: "What is the best ... for ...?", with a real need, budget or situation.
- comparison: asks how the leading options in the category compare for a real need. Never name any of them.
- alternatives: asks for alternatives to one well-known competitor.
${isLocal ? "- local: names the town or region.\n" : ""}Start with two best_for, then one comparison, one alternatives${isLocal ? ", one local" : ""}, then mix them.
Any business in the category must be able to be the answer, so never ask which of a few named ones is better.
Never name this business, its website or anything that gives it away. Never assume it is good.
Write the way people type: one plain sentence, under 20 words, no quotation marks.
If there is a list called "Already asked", do not repeat or reword anything in it.`;
}

/**
 * Writes the questions for a report. Fewer usable questions than asked for is a failure, never a
 * shorter report, because "2 of 3" and "2 of 5" must not look like the same test.
 */
export async function writeQuestions(
  { profile, domain }: Business,
  reader: StructuredModel,
  {
    count,
    existing = [],
    wait,
  }: { count: number; existing?: readonly string[]; wait?: (ms: number) => Promise<unknown> },
): Promise<{ questions: Question[]; costUsd: number }> {
  const isLocal = profile.location !== null;
  const data = [
    `Business: ${profile.name}`,
    `It is: ${profile.what}`,
    `For: ${profile.who}`,
    `Category: ${profile.category}`,
    ...(profile.location ? [`Location: ${profile.location}`] : []),
    ...(existing.length > 0 ? ["", "Already asked:", ...existing] : []),
  ].join("\n");

  return callModel(
    async (options) => {
      const reply = await reader.extract(
        {
          name: "questions",
          instructions: instructions(count + spareFor(count), isLocal),
          data,
          schema: replySchema,
        },
        options,
      );
      const names = brandVariants(profile.name, domain);
      const questions = usable(reply.data.questions, { names, existing, isLocal }).slice(0, count);
      if (questions.length < count) throw new ProviderError("unusable", { costUsd: reply.costUsd });
      return { questions, costUsd: reply.costUsd };
    },
    { wait },
  );
}

function usable(
  questions: readonly Question[],
  rules: { names: readonly string[]; existing: readonly string[]; isLocal: boolean },
): Question[] {
  const key = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  const seen = new Set(rules.existing.map(key));
  return questions
    .map(({ text, kind }) => ({ text: text.replace(/\s+/g, " ").trim(), kind }))
    .filter(({ text, kind }) => {
      if (text.length < MIN_LENGTH || text.length > MAX_LENGTH) return false;
      if (kind === "local" && !rules.isLocal) return false;
      if (findMentions(text, rules.names).length > 0) return false;
      if (isClosed(text)) return false;
      if (seen.has(key(text))) return false;
      seen.add(key(text));
      return true;
    });
}

/**
 * "Is Trello or Asana better?" can only be answered with Trello or Asana. Asking it would count
 * against everybody else, however good they are.
 */
function isClosed(text: string): boolean {
  if (!/\b(?:vs|versus|compared?|comparison|better|difference)\b/i.test(text)) return false;
  const names = text
    // The first word has a capital whatever it is, unless the question starts with a name.
    .replace(/^(?:how|is|are|which|what|who|should|does|do|can|between)\b/i, "")
    .match(/(?<![\p{L}\p{N}])\p{Lu}\p{Ll}[\p{L}\p{N}.'’&-]*(?:\s+\p{Lu}\p{Ll}[\p{L}\p{N}.'’&-]*)*/gu);
  return (names?.length ?? 0) > 1;
}
