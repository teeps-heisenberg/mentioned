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
  // https://platform.claude.com/docs/en/about-claude/pricing. Five times this above 100,000 tokens
  // in one prompt, which three searches do not come near.
  claude: {
    modelId: "claude-haiku-5-5",
    price: { inputPerMillion: 0.1, outputPerMillion: 0.5, perThousandSearches: 10 },
  },
  // https://aistudio.google.com/docs/pricing. Asked without search, see google.ts.
  gemini: {
    modelId: "gemini-3.5-flash-lite",
    price: { inputPerMillion: 0.3, outputPerMillion: 2.5, perThousandSearches: 0 },
  },
} as const satisfies Record<ModelName, ModelConfig>;
