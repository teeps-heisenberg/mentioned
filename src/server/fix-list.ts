import "server-only";
import { z } from "zod";
import { findEvidence, lostAnswers, type AskedQuestion, type Evidence } from "@/lib/fixes";
import type { Profile } from "@/lib/profile";
import type { Fix } from "@/lib/report-view";
import { callModel } from "./providers/call";
import { ProviderError, type StructuredModel } from "./providers/types";

const AT_MOST = 5;
/** Fewer than this is not worth paying for, unless there are fewer reasons to write about. */
const AT_LEAST = 3;
const TITLE_LENGTH = { min: 10, max: 90 };
const HOW_LENGTH = { min: 40, max: 500 };

const INSTRUCTIONS = `AI assistants were asked questions that buyers ask. Some answers left one business out. You tell its owner what to do, so that an assistant has a reason to name it next time.
Write up to ${AT_MOST + 2} things to do. For each one:
- title: an instruction that starts with a verb, under 12 words.
- how: two or three plain sentences. Say what to write, change or ask for, and where. Be specific to this business and to the question or site you point at.
- because: the ids of the lines below that it answers, such as Q3 or S1. At least one.
Use only the lines below. Never add a fact, number, price, feature or website that is not in them. Never say what the business already has or lacks, because you have not seen it. Never promise a result.
Put questions about the same need into one item. Do not write the same advice twice.
The S lines are sites that came up in the assistants' searches.
- If any S line says that the page looks like a list, one of the things to do must be to get on those lists. Put up to three of them in that one item, the ones that came up most, and name each site in how. You have not seen the pages, so say to look first whether the business is already on them, and then to write to the editor with what a reader would need to know.
- If an S line says that the site belongs to a business they named, or it looks like a competitor's own site, never suggest asking it for anything. Suggest covering the same ground on the business's own site.
- Suggest taking part in a community only if the site's name shows that it is one.
Never suggest fake or paid reviews, paid links, hidden text, or pages written for machines instead of buyers.
Write for an owner who has never done marketing. No jargon.`;

const replySchema = z.object({
  fixes: z.array(z.object({ title: z.string(), how: z.string(), because: z.array(z.string()) })),
});

type Draft = z.infer<typeof replySchema>["fixes"][number];

/**
 * Turns the answers that left a business out into things to do. The model words the advice and
 * points at the evidence. The code checks that the evidence exists, counts it, and puts the fix
 * that touches the most answers first. No evidence means no call and an empty list.
 */
export async function writeFixes(
  {
    profile,
    domain,
    questions,
  }: { profile: Profile; domain: string | null; questions: readonly AskedQuestion[] },
  reader: StructuredModel,
  { wait }: { wait?: (ms: number) => Promise<unknown> } = {},
): Promise<{ fixes: Fix[]; costUsd: number }> {
  const evidence = findEvidence(questions, domain);
  if (evidence.length === 0) return { fixes: [], costUsd: 0 };

  const data = [
    `Business: ${profile.name}`,
    `It is: ${profile.what}`,
    `For: ${profile.who}`,
    ...(profile.location ? [`Location: ${profile.location}`] : []),
    ...(domain ? [`Its own website: ${domain}`] : []),
    "",
    ...evidence.map(({ line }) => line),
  ].join("\n");

  return callModel(
    async (options) => {
      const reply = await reader.extract(
        { name: "fixes", instructions: INSTRUCTIONS, data, schema: replySchema },
        options,
      );
      const fixes = usable(reply.data.fixes, evidence, data);
      if (fixes.length < Math.min(AT_LEAST, evidence.length)) {
        throw new ProviderError("unusable", { costUsd: reply.costUsd });
      }
      return { fixes, costUsd: reply.costUsd };
    },
    { wait },
  );
}

function usable(drafts: readonly Draft[], evidence: readonly Evidence[], data: string): Fix[] {
  const seen = new Set<string>();
  return drafts
    .flatMap(({ title: rawTitle, how: rawHow, because }) => {
      const title = tidy(rawTitle).replace(/\.$/, "");
      const how = tidy(rawHow);
      const reasons = restsOn(evidence.filter(({ id }) => because.includes(id)));
      const key = title.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
      if (reasons.length === 0 || seen.has(key)) return [];
      if (!fits(title, TITLE_LENGTH) || !fits(how, HOW_LENGTH)) return [];
      if (addsFacts(`${title} ${how}`, data)) return [];
      seen.add(key);
      return {
        title,
        how,
        questions: reasons.flatMap(({ question }) => question ?? []),
        sources: reasons.flatMap(({ source }) => source ?? []),
        answers: lostAnswers(reasons),
      };
    })
    .sort((a, b) => b.answers - a.answers)
    .slice(0, AT_MOST);
}

/**
 * Getting on a list helps with the answers whose searches found that list, and no others. The model
 * tends to point at every question as well, which would make the fix look bigger than it is.
 */
function restsOn(cited: readonly Evidence[]): readonly Evidence[] {
  const lists = cited.filter(({ isList }) => isList);
  return lists.length > 0 ? lists : cited;
}

/** A number or a website that we did not give the model is something it made up. */
function addsFacts(text: string, data: string): boolean {
  const known = new Set(factsIn(data));
  return factsIn(text).some((fact) => !known.has(fact));
}

function factsIn(text: string): string[] {
  return text.toLowerCase().match(/(?:[a-z0-9-]+\.)+[a-z]{2,}|\d+/g) ?? [];
}

/** One line, with the dashes models like replaced by the commas people use. */
function tidy(text: string): string {
  return text.replace(/\s*\u2014\s*|\s+\u2013\s+/g, ", ").replace(/\s+/g, " ").trim();
}

function fits(text: string, { min, max }: { min: number; max: number }): boolean {
  return text.length >= min && text.length <= max;
}
