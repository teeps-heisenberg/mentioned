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
const UNKNOWN_PROBLEM = "Something went wrong on our side. Nothing was counted.";

/** Picks what this viewer may see. Every field is listed, so nothing new leaks by default. */
export function viewReport(report: Report, deviceHash: string | null): ReportView {
  const failed = report.status === "failed";
  const mayRestart =
    deviceHash === report.deviceHash &&
    !report.isSample &&
    report.run.trigger === "free" &&
    report.runCount < MAX_FREE_RUNS;
  return {
    publicId: report.publicId,
    subject: report.profile?.name ?? report.domain ?? report.givenName ?? "",
    domain: report.domain,
    described: report.givenName !== null,
    status: report.status,
    problem: failed
      ? {
          code: report.errorCode ?? "internal",
          message: PROBLEMS[report.errorCode ?? ""] ?? UNKNOWN_PROBLEM,
        }
      : null,
    profile: report.profile,
    isSample: report.isSample,
    canDescribe: mayRestart && (failed || (report.profile !== null && !report.profileCorrected)),
    canRetry: mayRestart && failed,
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
  };
}
