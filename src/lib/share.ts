import type { ReportView } from "./report-view";
import { listNames } from "./words";

const LONGEST_NAME = 36;

/** What a shared report says about itself, on its card and in the link preview. */
export function shareWords({
  subject,
  status,
  score,
}: Pick<ReportView, "subject" | "status" | "score">): {
  lead: string;
  marked: string | null;
  detail: string | null;
} {
  const name =
    subject.length > LONGEST_NAME ? `${subject.slice(0, LONGEST_NAME - 3).trimEnd()}...` : subject;
  if (status !== "done" || !score) {
    return { lead: "Does ChatGPT mention", marked: `${name}?`, detail: null };
  }
  const { mentionedCount, answeredCount } = score;
  const others = listNames(score.competitorShare.map((other) => other.name), 3);
  if (mentionedCount === 0) {
    return {
      lead: `ChatGPT did not mention ${name} in any of ${answeredCount} answers`,
      marked: null,
      detail: others ? `It named ${others} instead.` : null,
    };
  }
  return {
    lead: `ChatGPT mentioned ${name} in`,
    marked: `${mentionedCount} of ${answeredCount} answers`,
    detail: others ? `It named ${others} too.` : null,
  };
}
