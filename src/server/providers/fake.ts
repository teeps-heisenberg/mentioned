import "server-only";
import type { ModelName } from "@/lib/score";
import {
  ProviderError,
  type Answer,
  type ExtractRequest,
  type ModelProvider,
  type StructuredModel,
} from "./types";

/** An assistant that costs nothing and says what it is told to. For tests and local work. */
export function fakeProvider(
  name: ModelName,
  reply: (question: string, signal: AbortSignal) => Promise<Partial<Answer> & { text: string }>,
  modelId = "fake",
): ModelProvider {
  return {
    name,
    modelId,
    async ask(question, { signal }) {
      return {
        sources: [],
        usage: { tokensIn: 0, tokensOut: 0, searches: 0 },
        costUsd: 0,
        ...(await reply(question, signal)),
      };
    },
  };
}

/** A reader whose replies still go through the caller's schema, as a real model's would. */
export function fakeReader(
  reply: (request: Omit<ExtractRequest<unknown>, "schema">) => unknown,
): StructuredModel {
  return {
    modelId: "fake",
    async extract({ schema, ...request }) {
      const result = schema.safeParse(await reply(request));
      if (!result.success) throw new ProviderError("unusable", { cause: result.error });
      return { data: result.data, costUsd: 0 };
    },
  };
}
