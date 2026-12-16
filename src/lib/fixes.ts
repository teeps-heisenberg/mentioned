import { brandKey } from "./brand";
import { isSiteOf, looksLikeList, namedIn } from "./list-pages";
import { MODEL_LABEL } from "./report-view";
import type { ScoredAnswer } from "./score";
import { domainOf, isWithin } from "./url";
import { listNames } from "./words";

/** A numbered reason a fix may point at. Exactly one of `question` and `source` is set. */
export type Evidence = {
  id: string;
  line: string;
  question: number | null;
  source: string | null;
  /** The site has a list of such businesses that this one could be on. */
  isList: boolean;
  /** The answers that left the business out, each as "position model". */
  lost: ReadonlySet<string>;
};

export type AskedQuestion = {
  position: number;
  text: string;
  answers: readonly (Omit<ScoredAnswer, "status"> & { status: "pending" | "ok" | "error" })[];
};

const MOST_NAMED = 6;
/** Of sites with a list to be on, and of other sites. So neither kind can crowd out the other. */
const MOST_OF_EACH = 6;

/** Every stored reason the business was left out. `domain` is its own site, never a reason. */
export function findEvidence(
  questions: readonly AskedQuestion[],
  domain: string | null,
): Evidence[] {
  const asked: Evidence[] = [];
  const bySite = new Map<string, { all: Set<string>; list: Set<string> }>();
  const named = namedIn(questions);

  for (const { position, text, answers } of questions) {
    const left = answers.filter(({ status, mentioned }) => status === "ok" && mentioned === false);
    if (left.length === 0) continue;

    const instead = new Map(left.flatMap((one) => one.competitors.map((name) => [brandKey(name), name])));
    const others = [...instead.values()].slice(0, MOST_NAMED);
    asked.push({
      id: `Q${position}`,
      line: [
        `Q${position}: ${text}`,
        `Left out by ${listNames(left.map(({ model }) => MODEL_LABEL[model]), 3)}.`,
        others.length > 0 ? `Named instead: ${others.join(", ")}.` : "Nobody was named.",
      ].join(" "),
      question: position,
      source: null,
      isList: false,
      lost: new Set(left.map(({ model }) => `${position} ${model}`)),
    });

    for (const { model, sources } of left) {
      for (const page of sources) {
        const site = domainOf(page.url);
        if (!site || (domain !== null && isWithin(site, domain))) continue;
        const lost = bySite.get(site) ?? { all: new Set(), list: new Set() };
        bySite.set(site, lost);
        lost.all.add(`${position} ${model}`);
        if (looksLikeList(page, text)) lost.list.add(`${position} ${model}`);
      }
    }
  }

  const sites = [...bySite]
    .map(([source, { all, list }]) => {
      const rival = isSiteOf(source, named);
      const isList = !rival && list.size > 0;
      return { source, rival, isList, lost: isList ? list : all };
    })
    .sort((a, b) => b.lost.size - a.lost.size);
  const shown = [true, false].flatMap((kind) =>
    sites.filter(({ isList }) => isList === kind).slice(0, MOST_OF_EACH),
  );
  return [
    ...asked,
    ...shown
      .sort((a, b) => b.lost.size - a.lost.size)
      .map(({ source, rival, isList, lost }, index) => ({
        id: `S${index + 1}`,
        line: [
          `S${index + 1}: ${source} came up in the searches for ${lost.size} of the answers that left it out.`,
          ...(isList ? ["The page they found looks like a list that compares such businesses."] : []),
          ...(rival ? ["It belongs to a business they named."] : []),
        ].join(" "),
        question: null,
        source,
        isList,
        lost,
      })),
  ];
}

/** How many answers these reasons cover. One answer counts once. */
export function lostAnswers(evidence: readonly Evidence[]): number {
  return new Set(evidence.flatMap(({ lost }) => [...lost])).size;
}
