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

/** OpenAI adds utm_source=openai to links, which would make one page look like two. */
function withoutTracking(link: string): string {
  const url = new URL(link);
  url.searchParams.delete("utm_source");
  return url.href;
}
