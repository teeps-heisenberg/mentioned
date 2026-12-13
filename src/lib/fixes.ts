import { brandKey } from "./brand";
import { MODEL_LABEL } from "./report-view";
import type { ScoredAnswer } from "./score";
import { domainOf } from "./url";
import { listNames } from "./words";

/** A numbered reason a fix may point at. Exactly one of `question` and `source` is set. */
export type Evidence = {
  id: string;
  line: string;
  question: number | null;
  source: string | null;
  /** The answers that left the business out, each as "position model". */
  lost: ReadonlySet<string>;
};

export type AskedQuestion = {
  position: number;
  text: string;
  answers: readonly (Omit<ScoredAnswer, "status"> & { status: "pending" | "ok" | "error" })[];
};

const MOST_NAMED = 6;
const MOST_SOURCES = 12;

/** Every stored reason the business was left out. `domain` is its own site, never a reason. */
export function findEvidence(
  questions: readonly AskedQuestion[],
  domain: string | null,
): Evidence[] {
  const asked: Evidence[] = [];
  const bySource = new Map<string, Set<string>>();

  for (const { position, text, answers } of questions) {
    const left = answers.filter(({ status, mentioned }) => status === "ok" && mentioned === false);
    if (left.length === 0) continue;

    const named = new Map(left.flatMap((one) => one.competitors.map((name) => [brandKey(name), name])));
    const others = [...named.values()].slice(0, MOST_NAMED);
    asked.push({
      id: `Q${position}`,
      line: [
        `Q${position}: ${text}`,
        `Left out by ${listNames(left.map(({ model }) => MODEL_LABEL[model]), 3)}.`,
        others.length > 0 ? `Named instead: ${others.join(", ")}.` : "Nobody was named.",
      ].join(" "),
      question: position,
      source: null,
      lost: new Set(left.map(({ model }) => `${position} ${model}`)),
    });

    for (const { model, sources } of left) {
      for (const { url } of sources) {
        const site = domainOf(url);
        if (!site || isWithin(site, domain)) continue;
        const lost = bySource.get(site) ?? new Set();
        bySource.set(site, lost.add(`${position} ${model}`));
      }
    }
  }

  const sites = [...bySource].sort(([, a], [, b]) => b.size - a.size).slice(0, MOST_SOURCES);
  return [
    ...asked,
    ...sites.map(([source, lost], index) => ({
      id: `S${index + 1}`,
      line: `S${index + 1}: ${source} came up in the searches for ${lost.size} of the answers that left it out.`,
      question: null,
      source,
      lost,
    })),
  ];
}

/** How many answers these reasons cover. One answer counts once. */
export function lostAnswers(evidence: readonly Evidence[]): number {
  return new Set(evidence.flatMap(({ lost }) => [...lost])).size;
}

function isWithin(site: string, domain: string | null): boolean {
  return domain !== null && (site === domain || site.endsWith(`.${domain}`));
}
