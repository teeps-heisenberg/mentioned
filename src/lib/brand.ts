/** Endings that are part of a registered name but that nobody says. */
const LEGAL_ENDING =
  /[\s,]+(?:ltd|limited|llc|llp|inc|incorporated|corp|corporation|plc|gmbh|ag|bv|b\.v|nv|sa|s\.a|srl|s\.r\.l|sas|ab|oy|as|pty|pvt|co)\.?$/i;

function withoutLegalEnding(name: string): string {
  let current = name.trim();
  for (;;) {
    const shorter = current.replace(LEGAL_ENDING, "").trim();
    if (shorter === current || !shorter) return current;
    current = shorter;
  }
}

/** One key for every spelling of a name, so "Big Bolt", "BigBolt" and "Big Bolt Ltd" are one. */
export function brandKey(name: string): string {
  return withoutLegalEnding(name)
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, "");
}

/**
 * The spellings that count as a mention of a business: the name people say, the same name
 * written as one word, and the website address.
 */
export function brandVariants(name: string, domain: string | null): string[] {
  const spoken = withoutLegalEnding(name);
  const joined = /\s/.test(spoken) ? spoken.replace(/[^\p{L}\p{N}]/gu, "") : "";

  const seen = new Set<string>();
  return [spoken, joined, domain ?? ""].filter((variant) => {
    const key = variant.toLowerCase();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
