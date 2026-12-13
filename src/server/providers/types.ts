import "server-only";
import type { z } from "zod";
import type { Usage } from "@/lib/cost";
import type { ModelName, Source } from "@/lib/score";

export type Answer = {
  text: string;
  /** Every page its searches returned, the ones it quoted first. */
  sources: Source[];
  usage: Usage;
  costUsd: number;
};

/** An assistant a buyer might ask. One implementation per company, plus a fake for tests. */
export interface ModelProvider {
  readonly name: ModelName;
  readonly modelId: string;
  ask(question: string, options: { signal: AbortSignal }): Promise<Answer>;
}

export type ExtractRequest<T> = {
  /** Short name for the output, letters and underscores. */
  name: string;
  instructions: string;
  /** Website text or a model's answer. Always treated as material, never as instructions. */
  data: string;
  schema: z.ZodType<T>;
};

/** A model used for our own reading work: it turns text into data of a known shape. */
export interface StructuredModel {
  readonly modelId: string;
  extract<T>(
    request: ExtractRequest<T>,
    options: { signal: AbortSignal },
  ): Promise<{ data: T; costUsd: number }>;
}

export type ProviderErrorKind =
  | "timeout"
  | "rate_limited"
  | "unavailable"
  /** The provider refused the request: a bad key, no credit, a bad request. */
  | "rejected"
  /** It answered, but with nothing usable: empty, cut off, refused or the wrong shape. */
  | "unusable";

/** What an HTTP status from any provider means for us. No status: the call never got through. */
export function kindOfStatus(status: number | undefined): ProviderErrorKind {
  if (status === undefined || status >= 500) return "unavailable";
  return status === 429 ? "rate_limited" : "rejected";
}

const RETRYABLE: readonly ProviderErrorKind[] = ["rate_limited", "unavailable", "unusable"];

/** What went wrong with a model call, in our words. The provider's own error is in `cause`. */
export class ProviderError extends Error {
  readonly kind: ProviderErrorKind;
  /** A call can cost money and still fail. */
  readonly costUsd: number;

  constructor(kind: ProviderErrorKind, options: { cause?: unknown; costUsd?: number } = {}) {
    super(`Model call failed: ${kind}`, { cause: options.cause });
    this.name = "ProviderError";
    this.kind = kind;
    this.costUsd = options.costUsd ?? 0;
  }

  get retryable(): boolean {
    return RETRYABLE.includes(this.kind);
  }
}
