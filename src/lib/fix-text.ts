import { listPageOn } from "./list-pages";
import type { Fix, QuestionView } from "./report-view";

/** The list of fixes as plain text, for whoever is going to do the work. */
export function fixesAsText(
  name: string,
  fixes: readonly Fix[],
  questions: readonly QuestionView[],
): string {
  const parts = fixes.map(({ title, how, questions: about, sources }, index) => {
    const asked = questions.filter(({ position }) => about.includes(position));
    return [
      `${index + 1}. ${title}`,
      how,
      ...asked.map(({ text }) => `Buyers ask: ${text}`),
      ...sources.map((site) => {
        const list = listPageOn(site, questions);
        return list ? `List to be on: ${list}` : `Site they looked at: ${site}`;
      }),
    ].join("\n");
  });
  return [`What ${name} should fix first`, ...parts].join("\n\n");
}
