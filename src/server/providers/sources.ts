import type { Source } from "@/lib/score";
import { domainOf } from "@/lib/url";

/** Each page once, in the order given. The first mention wins, so cited pages go first. */
export function uniqueSources(found: readonly Source[]): Source[] {
  const byUrl = new Map<string, Source>();
  for (const { url, title } of found) {
    if (domainOf(url) === null) continue;
    const clean = withoutTracking(url);
    if (!byUrl.has(clean)) byUrl.set(clean, { url: clean, title });
  }
  return [...byUrl.values()];
}

/** What can decide which page an address opens, as in youtube.com/watch?v=... */
const PAGE_PARAMETERS = new Set(["v", "id", "p", "t", "f", "page_id", "story_id", "article"]);

/**
 * Search results carry tracking tags, partner codes and places within a page. One real answer had
 * the same price page five times because of them.
 */
function withoutTracking(link: string): string {
  const url = new URL(link);
  for (const name of [...url.searchParams.keys()]) {
    if (!PAGE_PARAMETERS.has(name.toLowerCase())) url.searchParams.delete(name);
  }
  url.hash = "";
  url.pathname = url.pathname.replace(/\/{2,}/g, "/");
  return url.href;
}
