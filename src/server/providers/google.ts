import "server-only";
import { ApiError, FinishReason, GoogleGenAI } from "@google/genai";
import { costUsd } from "@/lib/cost";
import { MODELS } from "./models";
import { kindOfStatus, ProviderError, type ModelProvider } from "./types";

const { modelId, price } = MODELS.gemini;
const MAX_OUTPUT_TOKENS = 6_000;

/**
 * Gemini answering from what it knows, with no live search. Google's terms only let a searched
 * answer be shown, unchanged, to the person who asked, and never analysed. We count names in
 * every answer and reports can be shared, so search must stay off here.
 */
export function createGemini(options: { apiKey: string; fetch?: typeof fetch }): ModelProvider {
  const client = new GoogleGenAI({
    apiKey: options.apiKey,
    // Retries are ours, so they are counted and limited the same way for every provider.
    httpOptions: { fetch: options.fetch, retryOptions: { attempts: 1 } },
  });

  return {
    name: "gemini",
    modelId,
    async ask(question, { signal }) {
      const response = await client.models
        .generateContent({
          model: modelId,
          contents: question,
          config: { abortSignal: signal, maxOutputTokens: MAX_OUTPUT_TOKENS },
        })
        .catch((cause: unknown) => {
          const status = cause instanceof ApiError ? cause.status : undefined;
          throw new ProviderError(signal.aborted ? "timeout" : kindOfStatus(status), { cause });
        });

      const counts = response.usageMetadata;
      const usage = {
        tokensIn: counts?.promptTokenCount ?? 0,
        tokensOut: (counts?.candidatesTokenCount ?? 0) + (counts?.thoughtsTokenCount ?? 0),
        searches: 0,
      };
      const spent = { costUsd: costUsd(usage, price) };
      const text = response.text?.trim();
      if (response.candidates?.[0]?.finishReason !== FinishReason.STOP || !text) {
        throw new ProviderError("unusable", spent);
      }
      return { text, sources: [], usage, ...spent };
    },
  };
}
