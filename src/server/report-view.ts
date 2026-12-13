import "server-only";
import type { ReportView } from "@/lib/report-view";
import type { Report } from "./report-store";

/** The first try and three more, counting failed ones. */
export const MAX_FREE_RUNS = 4;

const DESCRIBE_INSTEAD = "Describe your business instead. A name and one sentence are enough.";

/** Shown under a headline that already says what went wrong. */
const PROBLEMS: Record<string, string> = {
  site_unreachable: DESCRIBE_INSTEAD,
  blocked_address: DESCRIBE_INSTEAD,
  provider_failed: "ChatGPT did not answer just now. Nothing was counted.",
};
const PAID_PROBLEM = "Your payment is safe and you will not be charged again.";
const UNKNOWN_PROBLEM = "Something went wrong on our side. Nothing was counted.";

/** Picks what this viewer may see. Every field is listed, so nothing new leaks by default. */
export function viewReport(
  report: Report,
  {
    deviceHash,
    paid,
    tracker,
  }: { deviceHash: string | null; paid: boolean; tracker: boolean },
): ReportView {
  const failed = report.status === "failed";
  const mayRestart =
    deviceHash === report.deviceHash &&
    !report.isSample &&
    !report.isBought &&
    report.runCount < MAX_FREE_RUNS;
  const { trigger } = report.run;
  const full = trigger !== "free";
  const unchecked = report.questions.some(({ answers }) =>
    answers.some(({ status }) => status === "error"),
  );
  const unfinished = full && report.status === "done" && (unchecked || report.fixes === null);
  const mayResume = paid && (failed || unfinished);
  return {
    publicId: report.publicId,
    subject: report.profile?.name ?? report.domain ?? report.givenName ?? "",
    domain: report.domain,
    described: report.givenName !== null,
    status: report.status,
    problem: failed
      ? {
          code: report.errorCode ?? "internal",
          message: paid
            ? PAID_PROBLEM
            : (PROBLEMS[report.errorCode ?? ""] ?? UNKNOWN_PROBLEM),
        }
      : null,
    profile: report.profile,
    isSample: report.isSample,
    full,
    recheck: trigger === "weekly" || trigger === "manual",
    canDescribe: mayRestart && (failed || (report.profile !== null && !report.profileCorrected)),
    canRetry: (mayRestart && failed) || mayResume,
    startedAt: report.run.startedAt,
    finishedAt: report.run.finishedAt,
    questions: report.questions.map(({ id, position, text, answers }) => ({
      id,
      position,
      text,
      answers: answers.map((answer) => ({
        model: answer.model,
        modelId: answer.modelId,
        status: answer.status,
        text: answer.text,
        mentioned: answer.mentioned,
        position: answer.position,
        competitors: answer.competitors,
        sources: answer.sources,
      })),
    })),
    score: report.score,
    fixes: report.fixes,
    tracker:
      paid && tracker
        ? {
            checks: report.checks,
            nextCheckAt: report.nextCheckAt,
            failedCheckAt: report.failedCheckAt,
            checkedToday: report.checkedToday,
          }
        : null,
  };
}
