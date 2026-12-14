import { z } from "zod";
import { profileSchema } from "./profile";
import type { ModelName } from "./score";

/** What a browser gets to see of a report. The server builds it, the page checks it. */

const modelName = z.enum(["chatgpt", "claude", "gemini"]);

/** What people call each assistant, which is not the model's technical name. */
export const MODEL_LABEL: Record<ModelName, string> = {
  chatgpt: "ChatGPT",
  claude: "Claude",
  gemini: "Gemini",
};

/** Whether we may let it search the web before it answers. See `providers/google.ts`. */
export const SEARCHES_WEB: Record<ModelName, boolean> = {
  chatgpt: true,
  claude: true,
  gemini: false,
};

export const sourceSchema = z.object({ url: z.string(), title: z.string() });

export const answerViewSchema = z.object({
  model: modelName,
  modelId: z.string(),
  status: z.enum(["pending", "ok", "error"]),
  text: z.string().nullable(),
  mentioned: z.boolean().nullable(),
  position: z.number().nullable(),
  competitors: z.array(z.string()),
  sources: z.array(sourceSchema),
});

export const questionViewSchema = z.object({
  id: z.string(),
  position: z.number(),
  text: z.string(),
  answers: z.array(answerViewSchema),
});

const modelCount = z.object({ mentioned: z.number(), answered: z.number() });

export const scoreSchema = z.object({
  mentionedCount: z.number(),
  answeredCount: z.number(),
  perModel: z.partialRecord(modelName, modelCount),
  competitorShare: z.array(
    z.object({
      name: z.string(),
      answers: z.number(),
      share: z.number(),
      perModel: z.partialRecord(modelName, z.number()),
    }),
  ),
  topSources: z.array(z.object({ domain: z.string(), answers: z.number() })),
});

/** One thing to do, with what it rests on. We count and link the evidence; a model only words it. */
export const fixSchema = z.object({
  title: z.string(),
  how: z.string(),
  /** Positions of the questions it answers. */
  questions: z.array(z.number()),
  /** Sites the assistants used in answers that left the business out. */
  sources: z.array(z.string()),
  /** How many of the answers that left the business out it is about. */
  answers: z.number(),
});

/** One finished run of the 20 questions, as a point in the trend. */
export const checkSchema = z.object({
  startedAt: z.string(),
  mentionedCount: z.number(),
  answeredCount: z.number(),
});

export const reportStatusSchema = z.enum(["reading", "questions", "running", "done", "failed"]);

export const reportViewSchema = z.object({
  publicId: z.string(),
  /** The website, or the name of a business that was described. */
  subject: z.string(),
  domain: z.string().nullable(),
  /** The owner described the business, so there is no page to read. */
  described: z.boolean(),
  status: reportStatusSchema,
  /** Why it stopped, in words for the reader. */
  problem: z.object({ code: z.string(), message: z.string() }).nullable(),
  profile: profileSchema.nullable(),
  isSample: z.boolean(),
  /** The paid run: 20 questions on three assistants. Only ever sent to its buyer. */
  full: z.boolean(),
  /** The same questions asked another time, for a tracker. */
  recheck: z.boolean(),
  /** This viewer may say what the business is in their own words. */
  canDescribe: z.boolean(),
  canRetry: z.boolean(),
  startedAt: z.string(),
  finishedAt: z.string().nullable(),
  questions: z.array(questionViewSchema),
  score: scoreSchema.nullable(),
  /** What to do first. Null until a paid run has written it, and always null for a free one. */
  fixes: z.array(fixSchema).nullable(),
  /** Only ever sent to someone whose tracker is active. */
  tracker: z
    .object({
      /** Oldest first. The last is the newest that finished. */
      checks: z.array(checkSchema),
      nextCheckAt: z.string().nullable(),
      /** A later check that did not finish, so it is not shown and not counted. */
      failedCheckAt: z.string().nullable(),
      checkedToday: z.boolean(),
    })
    .nullable(),
});

/** What a viewer has paid for, and the key that opens it on another device. */
export const accessSchema = z.object({
  report: z.boolean(),
  tracker: z.boolean(),
  /** A subscription paid for on this device, the only place it can be managed from. */
  subscription: z.enum(["active", "past_due"]).nullable(),
  /** The tracker was cancelled and runs until this moment. */
  ending: z.object({ at: z.string(), keepsReport: z.boolean() }).nullable(),
  key: z.string().nullable(),
});

export type Access = z.infer<typeof accessSchema>;
export type Check = z.infer<typeof checkSchema>;
export type Fix = z.infer<typeof fixSchema>;
export type ReportView = z.infer<typeof reportViewSchema>;
export type QuestionView = z.infer<typeof questionViewSchema>;
export type AnswerView = z.infer<typeof answerViewSchema>;

export function isFinished(status: ReportView["status"]): boolean {
  return status === "done" || status === "failed";
}
