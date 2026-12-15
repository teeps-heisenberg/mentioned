import "server-only";
import { setTimeout as delay } from "node:timers/promises";
import { z } from "zod";
import { profileSchema, type Profile } from "@/lib/profile";
import {
  answerViewSchema,
  checkSchema,
  fixSchema,
  questionViewSchema,
  reportStatusSchema,
  scoreSchema,
  type Fix,
} from "@/lib/report-view";
import type { Score, Source } from "@/lib/score";
import { DatabaseError, type CallFunction } from "./database";
import type { Question } from "./question-gen";

const reportSchema = z.object({
  id: z.uuid(),
  publicId: z.string(),
  deviceHash: z.string(),
  domain: z.string().nullable(),
  url: z.string().nullable(),
  givenName: z.string().nullable(),
  description: z.string().nullable(),
  profile: profileSchema.nullable(),
  profileCorrected: z.boolean(),
  status: reportStatusSchema,
  errorCode: z.string().nullable(),
  isSample: z.boolean(),
  isBought: z.boolean(),
  createdAt: z.string(),
  runCount: z.number(),
  run: z.object({
    id: z.uuid(),
    trigger: z.enum(["free", "full", "weekly", "manual"]),
    startedAt: z.string(),
    finishedAt: z.string().nullable(),
  }),
  questions: z.array(
    questionViewSchema.extend({
      answers: z.array(answerViewSchema.extend({ id: z.uuid() })),
    }),
  ),
  score: scoreSchema.nullable(),
  fixes: z.array(fixSchema).nullable(),
  checks: z.array(checkSchema),
  nextCheckAt: z.string().nullable(),
  failedCheckAt: z.string().nullable(),
  checkedToday: z.boolean(),
});

/** A report as stored. Holds the owner's device hash, so it must never be sent to a browser. */
export type Report = z.infer<typeof reportSchema>;

export type SavedAnswer = {
  status: "ok" | "error";
  text: string | null;
  mentioned: boolean | null;
  position: number | null;
  competitors: string[];
  sources: Source[];
  latencyMs: number;
  tokensIn: number;
  tokensOut: number;
  searches: number;
  costUsd: number;
  error: string | null;
};

/** Thrown when another worker, or a restart, has taken over this report. */
export class LeaseLostError extends Error {
  constructor() {
    super("This worker no longer holds the report");
    this.name = "LeaseLostError";
  }
}

/**
 * The free part of a report, or with `full` everything in its latest run. Ask for the full one
 * only for the worker and for a viewer who has paid.
 */
export async function getReport(
  call: CallFunction,
  publicId: string,
  full: boolean,
): Promise<Report | null> {
  const value = await call("get_report", { p_public_id: publicId, p_full: full });
  return value === null ? null : reportSchema.parse(value);
}

/** What the address of a report looks like. Anything else is not worth a question to the database. */
export const PUBLIC_ID = /^[\w-]{16}$/;

const createdSchema = z.discriminatedUnion("result", [
  z.object({ result: z.enum(["created", "reused"]), publicId: z.string() }),
  z.object({ result: z.enum(["budget_reached", "rate_limited"]) }),
]);

export async function createAudit(
  call: CallFunction,
  audit: {
    publicId: string;
    deviceHash: string;
    ipHash: string;
    domain: string | null;
    url: string | null;
    name: string | null;
    description: string | null;
    perDay: number;
    dailyBudget: number;
  },
) {
  return createdSchema.parse(
    await call("create_audit", {
      p_public_id: audit.publicId,
      p_device_hash: audit.deviceHash,
      p_ip_hash: audit.ipHash,
      p_domain: audit.domain,
      p_url: audit.url,
      p_name: audit.name,
      p_description: audit.description,
      p_per_day: audit.perDay,
      p_daily_budget: audit.dailyBudget,
    }),
  );
}

/** Whether the models have cost less than this today. */
export async function hasBudgetLeft(call: CallFunction, dailyBudget: number): Promise<boolean> {
  return z.boolean().parse(await call("budget_left", { p_daily_budget: dailyBudget }));
}

export async function restartAudit(
  call: CallFunction,
  restart: {
    publicId: string;
    deviceHash: string;
    description: { name: string; description: string } | null;
    maxRuns: number;
    dailyBudget: number;
  },
) {
  return z.enum(["restarted", "not_found", "not_allowed", "budget_reached"]).parse(
    await call("restart_audit", {
      p_public_id: restart.publicId,
      p_device_hash: restart.deviceHash,
      p_name: restart.description?.name ?? null,
      p_description: restart.description?.description ?? null,
      p_max_runs: restart.maxRuns,
      p_daily_budget: restart.dailyBudget,
    }),
  );
}

/** Finishes a paid run that stopped, or asks again what could not be checked. */
export async function resumeRun(call: CallFunction, publicId: string, perDay: number) {
  return z
    .enum(["resumed", "not_found", "not_allowed", "rate_limited"])
    .parse(await call("resume_run", { p_public_id: publicId, p_per_day: perDay }));
}

/** Starts a tracker's own extra check. The stream of the page, or the daily call, then runs it. */
export async function checkNow(call: CallFunction, publicId: string) {
  return z
    .enum(["started", "not_found", "not_allowed", "rate_limited"])
    .parse(await call("check_now", { p_public_id: publicId }));
}

/** Starts the checks that are due, and comes back with the reports that have work waiting. */
export async function startDueChecks(call: CallFunction, limit: number): Promise<string[]> {
  return z.array(z.string()).parse(await call("start_due_checks", { p_limit: limit }));
}

export type Lease = ReturnType<typeof createLease>;

/**
 * Everything a worker may do to one report. Each write checks, in the same transaction, that
 * this worker still holds the report, and throws `LeaseLostError` when it does not.
 */
export function createLease(
  call: CallFunction,
  auditId: string,
  runId: string,
  saveAgainMs: readonly number[] = [],
) {
  const worker = crypto.randomUUID();
  const who = { p_audit_id: auditId, p_worker: worker };

  async function write(name: string, args: Record<string, unknown>) {
    if ((await call(name, { ...who, ...args })) !== true) throw new LeaseLostError();
  }

  /**
   * An answer takes seconds and money to get, so it is not thrown away because the database missed
   * one call. Only for writes that give the same result when they are done twice.
   */
  async function writeSurely(name: string, args: Record<string, unknown>) {
    for (const pause of saveAgainMs) {
      try {
        return await write(name, args);
      } catch (error) {
        if (!(error instanceof DatabaseError)) throw error;
        await delay(pause);
      }
    }
    return write(name, args);
  }

  return {
    take: async () => (await call("take_lease", who)) === true,
    renew: () => write("renew_lease", {}),
    release: async () => void (await call("release_lease", who)),
    saveProfile: (profile: Profile, costUsd: number) =>
      write("save_profile", { p_run_id: runId, p_profile: profile, p_cost: costUsd }),
    saveQuestions: (
      questions: Question[],
      models: { name: string; modelId: string }[],
      costUsd: number,
    ) =>
      write("save_questions", {
        p_run_id: runId,
        p_questions: questions,
        p_models: models,
        p_cost: costUsd,
      }),
    saveAnswer: (answerId: string, answer: SavedAnswer) =>
      writeSurely("save_answer", { p_answer_id: answerId, p_answer: answer }),
    /** Without fixes, only what the failed try cost is saved. */
    saveFixes: (fixes: Fix[] | null, costUsd: number) =>
      write("save_fixes", { p_run_id: runId, p_items: fixes, p_cost: costUsd }),
    finish: (score: Score) => writeSurely("finish_run", { p_run_id: runId, p_score: score }),
    fail: (errorCode: string, costUsd: number) =>
      writeSurely("fail_run", { p_run_id: runId, p_error_code: errorCode, p_cost: costUsd }),
  };
}
