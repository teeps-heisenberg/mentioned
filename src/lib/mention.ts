import { brandKey } from "./brand";

export type Span = { start: number; end: number };

export type MentionResult = {
  mentioned: boolean;
  /** Rank among the businesses named in the answer, starting at 1. Null when not mentioned. */
  position: number | null;
  /** The other businesses named, in the order the answer names them. */
  competitors: string[];
};

/**
 * Finds every mention of a business in an answer. Used for the verdict and for the highlighter,
 * so what is counted is exactly what is marked.
 */
export function findMentions(text: string, variants: readonly string[]): Span[] {
  const links = [...text.matchAll(/https?:\/\/[^\s)\]>"']+/gi)].map((match) => ({
    start: match.index,
    end: match.index + match[0].length,
    hostEnd: match.index + hostLength(match[0]),
  }));

  const spans: Span[] = [];
  for (const variant of variants) {
    const name = variant.trim();
    if (!name) continue;
    const isDomain = /^\S+\.\S+$/.test(name);
    for (const match of text.matchAll(namePattern(name, isDomain))) {
      const span = { start: match.index, end: match.index + match[0].length };
      const link = links.find(({ start, end }) => span.start >= start && span.start < end);
      // Inside a link only the site itself counts, not a page about you on another site.
      if (link && !(isDomain && span.end <= link.hostEnd)) continue;
      if (!isDomain && isOrdinaryWord(name, match[0])) continue;
      spans.push(span);
    }
  }

  spans.sort((a, b) => a.start - b.start || b.end - a.end);
  return spans.filter((span, index) => {
    const previousEnd = Math.max(0, ...spans.slice(0, index).map(({ end }) => end));
    return span.start >= previousEnd;
  });
}

/**
 * "Kit (formerly ConvertKit)" and "ConvertKit (now Kit)" are both Kit. "Calendly Free" and "Canva
 * Pro plan" are plans. Counted as businesses of their own, they would take answers away from the
 * real one. "Pro" alone can be part of a product's real name.
 */
function plainName(name: string): string {
  return name
    .trim()
    .replace(/^.+\((?:now|now called|renamed to)\s+([^()]+)\)$/i, "$1")
    .replace(/(\S)\s*\([^()]*\)$/, "$1")
    .replace(
      /\s+\(?(?:free|basic|starter|standard|individual|personal|pro|plus|premium|team|teams|business|enterprise)\s+(?:plan|tier|version|edition)\)?$/i,
      "",
    )
    .replace(/\s+\(?free\)?$/i, "");
}

/**
 * The verdict for one answer. `businesses` is the list a model read out of the answer; a name
 * that is not really in the text is dropped, and so is any spelling of the reader's own name.
 */
export function analyzeMentions(
  text: string,
  variants: readonly string[],
  businesses: readonly string[],
): MentionResult {
  const own = findMentions(text, variants)[0];
  const ownKeys = new Set(variants.map(brandKey));
  const seen = new Set<string>();

  const others = businesses
    .map(plainName)
    .flatMap((name) => {
      const key = brandKey(name);
      const isOwn = ownKeys.has(key) || findMentions(name, variants).length > 0;
      const first = findMentions(text, [name])[0];
      return key && !isOwn && first ? [{ name, key, start: first.start }] : [];
    })
    .sort((a, b) => a.start - b.start)
    .filter(({ key }) => !seen.has(key) && seen.add(key));

  return {
    mentioned: own !== undefined,
    position: own ? 1 + others.filter(({ start }) => start < own.start).length : null,
    competitors: others.map(({ name }) => name),
  };
}

function hostLength(link: string): number {
  const afterScheme = link.indexOf("://") + 3;
  const end = link.slice(afterScheme).search(/[/?#]/);
  return end === -1 ? link.length : afterScheme + end;
}

function namePattern(name: string, isDomain: boolean): RegExp {
  const body = name
    .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
    .replace(/['’]/g, "['’]")
    .replace(/\s+&\s+/g, " (?:&|and) ")
    .replace(/\s+/g, "[\\s-]+");
  // Not inside a longer word, and not the second half of a hyphenated name such as T-Mobile.
  const before = "(?<![\\p{L}\\p{N}_]|[\\p{L}\\p{N}]-)";
  // acmetools.com must not match inside acmetools.com.au.
  const after = isDomain ? "(?![\\p{L}\\p{N}_-]|\\.[\\p{L}\\p{N}])" : "(?![\\p{L}\\p{N}_])";
  return new RegExp(`${before}${body}${after}`, "giu");
}

/** "linear" in "a linear process" is not the product Linear. Brands keep their capital. */
function isOrdinaryWord(name: string, match: string): boolean {
  const oneWord = !/\s/.test(name);
  return oneWord && name !== name.toLowerCase() && match === match.toLowerCase();
}
