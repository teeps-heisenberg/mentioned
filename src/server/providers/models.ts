import "server-only";
import type { Price } from "@/lib/cost";
import type { ModelName } from "@/lib/score";

export type ModelConfig = { modelId: string; price: Price };

/** The one place model ids and list prices live. Prices checked on 13 December 2026. */
export const MODELS = {
  // https://developers.openai.com/api/docs/pricing
  chatgpt: {
    modelId: "gpt-6-luna",
    price: { inputPerMillion: 0.1, outputPerMillion: 0.5, perThousandSearches: 10 },
  },
} as const satisfies Partial<Record<ModelName, ModelConfig>>;
