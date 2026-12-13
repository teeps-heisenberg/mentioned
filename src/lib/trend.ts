import type { Check } from "./report-view";

/** How much of what could be checked mentioned the reader, from 0 to 1. */
export function shareOf({ mentionedCount, answeredCount }: Check): number {
  return answeredCount === 0 ? 0 : mentionedCount / answeredCount;
}

/** One or two failed answers do not matter. A whole assistant missing does. */
const ALIKE = 0.9;

/**
 * What changed since the check before, or null when there is none. Shares are compared, because an
 * assistant that did not answer leaves fewer answers to count.
 */
export function changeWords(checks: readonly Check[]): string | null {
  const now = checks.at(-1);
  const before = checks.at(-2);
  if (!now || !before) return null;
  const words = ({ mentionedCount, answeredCount }: Check) =>
    `${mentionedCount} of ${answeredCount}`;
  const step = shareOf(now) - shareOf(before);
  const change =
    step === 0
      ? `The same as the check before: ${words(now)} answers.`
      : `${step > 0 ? "Up" : "Down"} from ${words(before)} to ${words(now)} answers since the check before.`;
  const fewer = Math.min(now.answeredCount, before.answeredCount);
  const more = Math.max(now.answeredCount, before.answeredCount);
  return fewer >= more * ALIKE
    ? change
    : `${change} Fewer answers could be checked one of those times, so compare with care.`;
}
