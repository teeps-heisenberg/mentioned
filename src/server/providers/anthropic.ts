import "server-only";
import Anthropic, {
  APIConnectionTimeoutError,
  APIError,
  APIUserAbortError,
  type ClientOptions,
} from "@anthropic-ai/sdk";
import { costUsd } from "@/lib/cost";
import { MODELS } from "./models";
import { uniqueSources } from "./sources";
import { kindOfStatus, ProviderError, type ModelProvider } from "./types";

const { modelId, price } = MODELS.claude;

/** The same limit as ChatGPT has, so the two are asked under the same conditions. */
const MAX_SEARCHES = 3;
const MAX_OUTPUT_TOKENS = 6_000;

/** Claude with web search on, the way a buyer meets it. */
export function createClaude(options: Pick<ClientOptions, "apiKey" | "fetch">): ModelProvider {
  // Retries are ours, so they are counted and limited the same way for every provider.
  const client = new Anthropic({ ...options, maxRetries: 0 });

  return {
    name: "claude",
    modelId,
    // Only the question is sent: any hint from us would change what a buyer would be told.
    async ask(question, { signal }) {
      const message = await client.messages
        .create(
          {
            model: modelId,
            max_tokens: MAX_OUTPUT_TOKENS,
            messages: [{ role: "user", content: question }],
            output_config: { effort: "low" },
            tools: [{ type: "web_search_20250305", name: "web_search", max_uses: MAX_SEARCHES }],
          },
          { signal },
        )
        .catch((cause: unknown) => {
          throw new ProviderError(kindOf(cause, signal), { cause });
        });

      const usage = {
        tokensIn: message.usage.input_tokens,
        tokensOut: message.usage.output_tokens,
        searches: message.usage.server_tool_use?.web_search_requests ?? 0,
      };
      const spent = { costUsd: costUsd(usage, price) };

      const searches = message.content.filter((block) => block.type === "web_search_tool_result");
      const results = searches.flatMap(({ content }) => (Array.isArray(content) ? content : []));
      // A failed search comes inside a normal reply, and the answer would then be from memory.
      const searchWasDown = searches.some(
        ({ content }) => !Array.isArray(content) && content.error_code !== "max_uses_exceeded",
      );
      if (searchWasDown && results.length === 0) throw new ProviderError("unavailable", spent);

      // What comes before the last search is Claude saying what it is about to do.
      const lastSearch = message.content.findLastIndex(
        ({ type }) => type === "web_search_tool_result",
      );
      const answer = message.content
        .slice(lastSearch + 1)
        .filter((block) => block.type === "text");
      const text = answer.map((block) => block.text).join("").trim();
      if (message.stop_reason !== "end_turn" || !text) throw new ProviderError("unusable", spent);

      const cited = answer.flatMap(({ citations }) =>
        (citations ?? []).flatMap((note) =>
          note.type === "web_search_result_location" ? [note] : [],
        ),
      );
      const sources = uniqueSources(
        [...cited, ...results].map(({ url, title }) => ({ url, title: title ?? "" })),
      );
      return { text, sources, usage, ...spent };
    },
  };
}

function kindOf(error: unknown, signal: AbortSignal) {
  if (signal.aborted || error instanceof APIUserAbortError) return "timeout";
  if (error instanceof APIConnectionTimeoutError) return "timeout";
  return kindOfStatus(error instanceof APIError ? error.status : undefined);
}
