import type { Score, Source } from "./score";
import { domainOf } from "./url";

/**
 * Facts shown next to the price. Every number is counted from the stored free run, and a fact
 * with nothing behind it is left out. `domain` is null when the business was described, not read.
 */
export function teaserFacts(
  score: Score,
  answers: readonly { status: string; sources: readonly Source[] }[],
  domain: string | null,
): string[] {
  const facts: string[] = [];

  const leader = score.competitorShare[0];
  if (leader) {
    const you = score.mentionedCount === 0 ? "none" : String(score.mentionedCount);
    facts.push(
      `${leader.name} was named in ${leader.answers} of ${score.answeredCount} answers. You were named in ${you}.`,
    );
  }

  const worked = answers.filter(({ status }) => status === "ok");
  const pages = new Set(worked.flatMap(({ sources }) => sources.map(({ url }) => url)));
  if (pages.size > 0) {
    // Found, not read: the list has every page its searches returned, quoted or not.
    const found = `ChatGPT's searches found ${pages.size} ${pages.size === 1 ? "page" : "pages"}.`;
    facts.push(domain ? `${found} ${ownPages([...pages], domain)}` : found);
  }

  return facts;
}

/** Names the site, because a business can have pages on an address we do not know about. */
function ownPages(pages: readonly string[], domain: string): string {
  const own = pages.filter((page) => {
    const host = domainOf(page);
    return host === domain || host?.endsWith(`.${domain}`);
  }).length;
  if (own === 0) return pages.length === 1 ? `It is not on ${domain}.` : `None of them is on ${domain}.`;
  if (pages.length === 1) return `It is on ${domain}.`;
  return `${own} of them ${own === 1 ? "is" : "are"} on ${domain}.`;
}
