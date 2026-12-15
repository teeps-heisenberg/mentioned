/** "A", "A and B", "A, B and C", "A, B, C and 4 others". */
export function listNames(names: readonly string[], atMost: number): string {
  const extra = names.length - atMost;
  // "and 1 other" is longer than just saying the name.
  const shown = extra > 1 ? names.slice(0, atMost) : [...names];
  const last = extra > 1 ? `${extra} others` : shown.pop();
  return shown.length > 0 ? `${shown.join(", ")} and ${last}` : (last ?? "");
}

const ORDINALS = ["first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth", "tenth"];

export function ordinal(position: number): string {
  return ORDINALS[position - 1] ?? `at number ${position}`;
}

const NUMBERS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];

export function numberWord(count: number): string {
  return NUMBERS[count] ?? String(count);
}

/** "13 December 2026". Fixed to UTC, so the server and the browser print the same day. */
export function longDate(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "UTC" }).format(new Date(iso));
}
