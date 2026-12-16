import { brandKey } from "./brand";
import { domainOf, isWithin } from "./url";

type Page = { url: string; title: string };
type Asked = {
  text: string;
  answers: readonly {
    mentioned: boolean | null;
    competitors: readonly string[];
    sources: readonly Page[];
  }[];
};

const LIST = /\b(?:best|alternatives|comparisons?|compared|roundup|top \d+|\d+ top)\b/i;
/** Advice, or a few named products against each other. Nobody can be added to those. */
const NOT_A_LIST = /\b(?:best (?:practices?|ways?)|vs|versus)\b/i;
/** Words that say nothing about what somebody is looking for. */
const PLAIN = new Set(
  ("the and for are what which how who does can should with that this from your you its their there " +
    "good better best top leading free small big new more most use using work works need wants want " +
    "business company compare compared comparison alternative")
    .split(" ")
    .map(singular),
);
/** Anybody can write here, so there is no editor to ask. */
const OPEN_TO_ALL = [
  "reddit.com",
  "quora.com",
  "youtube.com",
  "wikipedia.org",
  "medium.com",
  "facebook.com",
  "linkedin.com",
  "x.com",
];

/**
 * Whether a page looks like "the 10 best tools for this", and "this" is what the buyer asked about.
 * Judged by its address and title alone. Those are written by strangers, so they are read here by
 * plain matching and shown to no model.
 */
export function looksLikeList({ url, title }: Page, question: string): boolean {
  const site = domainOf(url);
  if (!site || OPEN_TO_ALL.some((open) => isWithin(site, open))) return false;
  const words = `${new URL(url).pathname.replace(/[^\p{L}\p{N}]+/gu, " ")} | ${title}`;
  if (!LIST.test(words) || NOT_A_LIST.test(words)) return false;
  const asked = topics(question);
  return [...topics(words)].some((word) => asked.has(word));
}

/** Near enough to see "tools" and "tool" as one word. */
function singular(word: string): string {
  return word.replace(/s$/, "");
}

/** The words that carry the subject. */
function topics(text: string): Set<string> {
  const words = text.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) ?? [];
  return new Set(words.map(singular).filter((word) => !PLAIN.has(word)));
}

/** Every business that any answer named, one key for each. */
export function namedIn(questions: readonly Pick<Asked, "answers">[]): ReadonlySet<string> {
  return new Set(
    questions.flatMap(({ answers }) => answers.flatMap(({ competitors }) => competitors.map(brandKey))),
  );
}

/** Whether a site belongs to one of these businesses: beehiiv.com, or blog.beehiiv.com. */
export function isSiteOf(site: string, named: ReadonlySet<string>): boolean {
  const parts = site.split(".").slice(0, -1);
  return named.has(brandKey(site)) || parts.some((part) => named.has(brandKey(part)));
}

/**
 * The list on this site that most of the answers that left the business out came across. None on
 * the site of a business they named: a rival's own list is not one to ask for a place on.
 */
export function listPageOn(site: string, questions: readonly Asked[]): string | null {
  if (isSiteOf(site, namedIn(questions))) return null;
  const found = new Map<string, number>();
  for (const { text, answers } of questions) {
    for (const { mentioned, sources } of answers) {
      if (mentioned !== false) continue;
      for (const page of sources) {
        if (domainOf(page.url) !== site || !looksLikeList(page, text)) continue;
        found.set(page.url, (found.get(page.url) ?? 0) + 1);
      }
    }
  }
  return [...found].sort(([, a], [, b]) => b - a)[0]?.[0] ?? null;
}
