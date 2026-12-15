import "server-only";
import { setTimeout as delay } from "node:timers/promises";
import { brandVariants } from "@/lib/brand";
import { isFinished } from "@/lib/report-view";
import { scoreRun, type ModelName } from "@/lib/score";
import { analyzeAnswer } from "./analyze";
import type { CallFunction } from "./database";
import { AppError } from "./errors";
import type { fetchPage } from "./fetch-page";
import { writeFixes } from "./fix-list";
import { logger } from "./logger";
import { callModel } from "./providers/call";
import { ProviderError, type ModelProvider, type StructuredModel } from "./providers/types";
import { writeQuestions } from "./question-gen";
import { createLease, getReport, LeaseLostError, type Lease, type Report } from "./report-store";
import { describedProfile, siteProfile } from "./site-reader";

const FREE_QUESTIONS = 5;
const FULL_QUESTIONS = 20;
/** Calls in flight for each assistant. */
const AT_ONCE = 4;
const HEARTBEAT_MS = 10_000;
/** After this many failures in one round an assistant is left alone until the next round. */
const MAX_FAILURES = 3;
/**
 * A busy assistant is often fine again within a minute, while the others are still answering. What
 * it missed is asked again after each of these pauses.
 */
const PAUSES_MS = [10_000, 30_000];
/** How long to wait before saving an answer again when the database did not take it. */
const SAVE_AGAIN_MS = [1_000, 4_000];
const BUSY: readonly string[] = ["unavailable", "rate_limited"];
/** Leaves room to finish the calls already made before the platform ends the request. */
const STOP_AFTER_MS = 240_000;

export type Services = {
  call: CallFunction;
  reader: StructuredModel;
  /** The assistants to ask: ChatGPT for a free report, all three for a paid one. */
  providers: (full: boolean) => readonly ModelProvider[];
  fetchText?: typeof fetchPage;
};

/**
 * Does whatever is left to do for a report, then saves the result. Safe to call at any time and
 * from several requests at once: only the holder of the lease works, and finished steps are kept,
 * so a run that was cut off continues where it stopped. Never throws.
 */
export async function runAudit(
  publicId: string,
  services: Services,
  {
    requestId,
    stopAfterMs = STOP_AFTER_MS,
    pausesMs = PAUSES_MS,
    saveAgainMs = SAVE_AGAIN_MS,
  }: {
    requestId?: string;
    stopAfterMs?: number;
    pausesMs?: readonly number[];
    saveAgainMs?: readonly number[];
  } = {},
): Promise<void> {
  const started = performance.now();
  const outOfTime = () => performance.now() - started > stopAfterMs;
  let auditId: string | undefined;
  let lease: Lease | undefined;
  let heartbeat: NodeJS.Timeout | undefined;

  try {
    const report = await getReport(services.call, publicId, true);
    if (!report || isFinished(report.status)) return;
    auditId = report.id;

    const held = createLease(services.call, report.id, report.run.id, saveAgainMs);
    if (!(await held.take())) return;
    lease = held;
    // A missed beat is not an error here: the next write finds out whether the lease is gone.
    heartbeat = setInterval(() => void held.renew().catch(() => {}), HEARTBEAT_MS);

    // Read again: another worker may have finished a step before we took over.
    const current = await reload(publicId, services);
    if (current.run.id !== report.run.id) {
      // Started again in between. The next offer of work reads the new run.
      await held.release();
      return;
    }
    const prepared = await prepare(current, services, held);
    await answerAll(prepared, services, held, { outOfTime, pausesMs });

    const final = await reload(publicId, services);
    const answers = final.questions.flatMap((question) => question.answers);
    if (answers.some(({ status }) => status === "pending")) {
      await held.release();
      logger.info("audit_paused", { requestId, auditId });
      return;
    }
    const score = scoreRun(
      answers.map((answer) => ({ ...answer, status: answer.status === "ok" ? "ok" : "error" })),
    );
    if (score.answeredCount === 0) throw new ProviderError("unavailable");
    if (isFull(final) && final.fixes === null) {
      if (outOfTime()) {
        await held.release();
        logger.info("audit_paused", { requestId, auditId });
        return;
      }
      await saveFixList(final, services, held);
    }
    await held.finish(score);
    logger.info("audit_finished", {
      requestId,
      auditId,
      count: score.answeredCount,
      durationMs: Math.round(performance.now() - started),
    });
  } catch (error) {
    if (error instanceof LeaseLostError) {
      logger.info("audit_lease_lost", { requestId, auditId });
      return;
    }
    const code =
      error instanceof AppError
        ? error.code
        : error instanceof ProviderError
          ? "provider_failed"
          : "internal";
    logger.error("audit_failed", { requestId, auditId, code, error });
    const costUsd = error instanceof ProviderError ? error.costUsd : 0;
    await lease?.fail(code, costUsd).catch((cause: unknown) => {
      logger.error("audit_failure_not_saved", { requestId, auditId, error: cause });
    });
  } finally {
    clearInterval(heartbeat);
  }
}

async function reload(publicId: string, { call }: Services): Promise<Report> {
  const report = await getReport(call, publicId, true);
  if (!report) throw new LeaseLostError();
  return report;
}

/** Makes sure the report has a profile and its questions. */
async function prepare(report: Report, services: Services, lease: Lease): Promise<Report> {
  let { profile } = report;
  if (!profile) {
    const read = await readBusiness(report, services);
    profile = read.profile;
    await lease.saveProfile(profile, read.costUsd);
  }
  const full = isFull(report);
  const missing = (full ? FULL_QUESTIONS : FREE_QUESTIONS) - report.questions.length;
  const begun = report.questions.some(({ answers }) => answers.length > 0);
  if (missing <= 0 && begun) return report;

  // A later check asks the questions that exist. A trend over other ones would mean nothing.
  const { questions, costUsd } =
    missing > 0
      ? await writeQuestions({ profile, domain: report.domain }, services.reader, {
          count: missing,
          existing: report.questions.map(({ text }) => text),
        })
      : { questions: [], costUsd: 0 };
  const models = services.providers(full).map(({ name, modelId }) => ({ name, modelId }));
  await lease.saveQuestions(questions, models, costUsd);
  return reload(report.publicId, services);
}

/** Anything but a free run was paid for. */
function isFull({ run }: Report): boolean {
  return run.trigger !== "free";
}

/** Adds what to fix first. A report without it is still worth having, so a failure is not fatal. */
async function saveFixList(report: Report, { reader }: Services, lease: Lease): Promise<void> {
  const { profile, domain, questions } = report;
  if (!profile) throw new Error("A report with answers has no profile");
  try {
    const { fixes, costUsd } = await writeFixes({ profile, domain, questions }, reader);
    await lease.saveFixes(fixes, costUsd);
  } catch (error) {
    if (!(error instanceof ProviderError)) throw error;
    logger.warn("fix_list_failed", { auditId: report.id, code: error.kind, error: error.cause });
    await lease.saveFixes(null, error.costUsd);
  }
}

function readBusiness(report: Report, { reader, fetchText }: Services) {
  const { givenName, description, url } = report;
  if (givenName && description) return describedProfile({ name: givenName, description }, reader);
  if (url) return siteProfile(url, reader, { fetchText });
  throw new Error("A report has neither a website nor a description");
}

/** Asks every waiting question, a few at a time per assistant. A failed answer is saved as failed. */
async function answerAll(
  report: Report,
  services: Services,
  lease: Lease,
  { outOfTime, pausesMs }: { outOfTime: () => boolean; pausesMs: readonly number[] },
): Promise<void> {
  const waiting = report.questions.flatMap((question) =>
    question.answers
      .filter(({ status }) => status === "pending")
      .map((answer) => ({ answer, question: question.text, wasted: 0 })),
  );
  const names = brandVariants(report.profile?.name ?? "", report.domain);
  const providers = new Map(services.providers(isFull(report)).map((one) => [one.name, one]));
  let stopped = false;

  /** Asks one assistant everything in its line, and returns what is worth asking again later. */
  async function askRound(
    model: ModelName,
    line: typeof waiting,
    isLast: boolean,
  ): Promise<typeof waiting> {
    const provider = providers.get(model);
    const later: typeof waiting = [];
    let failures = 0;
    let isBusy = false;

    async function worker() {
      for (let next = line.shift(); next && !stopped; next = line.shift()) {
        if (outOfTime()) return;
        const result =
          provider && failures < MAX_FAILURES
            ? await answerOne(next.question, provider, names, services.reader)
            : unanswered(isBusy ? "unavailable" : "skipped", 0, 0);
        const wasted = next.wasted + result.costUsd;
        if (result.status === "error") {
          failures += 1;
          isBusy ||= BUSY.includes(result.error);
          if (!isLast && BUSY.includes(result.error)) {
            later.push({ ...next, wasted });
            continue;
          }
        }
        await lease.saveAnswer(next.answer.id, { ...result, costUsd: wasted });
      }
    }
    await Promise.all(Array.from({ length: AT_ONCE }, worker));
    return later;
  }

  // A slow or broken assistant holds up only its own line.
  async function askAll(model: ModelName, line: typeof waiting) {
    for (let round = 0; line.length > 0 && !stopped && !outOfTime(); round++) {
      if (round > 0) await delay(pausesMs[round - 1]);
      line = await askRound(model, line, round >= pausesMs.length);
    }
  }

  const lines = Map.groupBy(waiting, ({ answer }) => answer.model);
  try {
    await Promise.all([...lines].map(([model, line]) => askAll(model, line)));
  } finally {
    stopped = true;
  }
}

async function answerOne(
  question: string,
  provider: ModelProvider,
  names: readonly string[],
  reader: StructuredModel,
) {
  const started = performance.now();
  const elapsed = () => Math.round(performance.now() - started);
  let spent = 0;
  try {
    const answer = await callModel((options) => provider.ask(question, options));
    spent = answer.costUsd;
    const latencyMs = elapsed();
    const { costUsd, ...verdict } = await analyzeAnswer(answer.text, names, reader);
    return {
      status: "ok" as const,
      text: answer.text,
      ...verdict,
      sources: answer.sources,
      latencyMs,
      ...answer.usage,
      costUsd: spent + costUsd,
      error: null,
    };
  } catch (error) {
    if (!(error instanceof ProviderError)) throw error;
    logger.warn("answer_failed", { model: provider.name, code: error.kind, error: error.cause });
    return unanswered(error.kind, elapsed(), spent + error.costUsd);
  }
}

function unanswered(error: string, latencyMs: number, costUsd: number) {
  return {
    status: "error" as const,
    text: null,
    mentioned: null,
    position: null,
    competitors: [],
    sources: [],
    latencyMs,
    tokensIn: 0,
    tokensOut: 0,
    searches: 0,
    costUsd,
    error,
  };
}
