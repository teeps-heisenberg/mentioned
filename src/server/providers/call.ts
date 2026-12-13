import "server-only";
import { setTimeout as delay } from "node:timers/promises";
import { ProviderError } from "./types";

const MODEL_TIMEOUT_MS = 45_000;

type CallOptions = { timeoutMs?: number; wait?: (ms: number) => Promise<unknown> };

/**
 * Makes one model call with a deadline, and repeats it once when that can help. The cost of a
 * failed attempt is added to the result, or to the error, so nothing spent goes uncounted.
 */
export async function callModel<T extends { costUsd: number }>(
  call: (options: { signal: AbortSignal }) => Promise<T>,
  { timeoutMs = MODEL_TIMEOUT_MS, wait = delay }: CallOptions = {},
): Promise<T> {
  const attempt = () => call({ signal: AbortSignal.timeout(timeoutMs) });

  let wasted = 0;
  try {
    return await attempt();
  } catch (error) {
    if (!(error instanceof ProviderError) || !error.retryable) throw error;
    wasted = error.costUsd;
  }

  await wait(500 + Math.random() * 1_000);
  try {
    const result = await attempt();
    return { ...result, costUsd: result.costUsd + wasted };
  } catch (error) {
    if (!(error instanceof ProviderError)) throw error;
    throw new ProviderError(error.kind, { cause: error.cause, costUsd: error.costUsd + wasted });
  }
}
