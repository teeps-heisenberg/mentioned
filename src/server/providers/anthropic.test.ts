import { describe, expect, it } from "vitest";
import { createClaude } from "./anthropic";
import { ProviderError } from "./types";

const text = (words: string, ...cited: [url: string, title: string][]) => ({
  type: "text",
  text: words,
  citations: cited.map(([url, title]) => ({
    type: "web_search_result_location",
    url,
    title,
    cited_text: "",
    encrypted_index: "",
  })),
});
const asked = { type: "server_tool_use", id: "s", name: "web_search", input: { query: "q" } };
const found = (...urls: string[]) => ({
  type: "web_search_tool_result",
  tool_use_id: "s",
  content: urls.map((url) => ({ type: "web_search_result", url, title: `Title of ${url}` })),
});
const searchFailed = (error_code: string) => ({
  type: "web_search_tool_result",
  tool_use_id: "s",
  content: { type: "web_search_tool_result_error", error_code },
});

const reply = (content: unknown[], stop_reason = "end_turn") => ({
  id: "m",
  type: "message",
  role: "assistant",
  model: "claude-haiku-5-5",
  content,
  stop_reason,
  usage: {
    input_tokens: 10_000,
    output_tokens: 1_000,
    server_tool_use: { web_search_requests: 2, web_fetch_requests: 0 },
  },
});

/** The real SDK with only the network replaced. Remembers what was sent. */
function setup(status: number, body: unknown) {
  const sent: Record<string, unknown>[] = [];
  const claude = createClaude({
    apiKey: "test",
    fetch: async (_url, init) => {
      init?.signal?.throwIfAborted();
      sent.push(JSON.parse(String(init?.body)));
      return Response.json(body, { status });
    },
  });
  return { claude, sent };
}

const signal = AbortSignal.timeout(5_000);

async function failure(promise: Promise<unknown>): Promise<ProviderError> {
  const error = await promise.catch((thrown: unknown) => thrown);
  if (error instanceof ProviderError) return error;
  throw new Error("Expected a ProviderError");
}

describe("asking Claude", () => {
  it("returns the final answer, the pages used and the cost", async () => {
    const { claude } = setup(
      200,
      reply([
        text("I will look that up."),
        asked,
        found("https://g2.com/a", "https://blog.example.com/x"),
        text("Try "),
        text("Bolt.", ["https://g2.com/a", "Best tools"]),
      ]),
    );
    await expect(claude.ask("Which tool?", { signal })).resolves.toEqual({
      text: "Try Bolt.",
      sources: [
        { url: "https://g2.com/a", title: "Best tools" },
        { url: "https://blog.example.com/x", title: "Title of https://blog.example.com/x" },
      ],
      usage: { tokensIn: 10_000, tokensOut: 1_000, searches: 2 },
      costUsd: 0.0215,
    });
  });

  it("sends the question alone, with a limited web search", async () => {
    const { claude, sent } = setup(200, reply([text("Try Bolt.")]));
    await claude.ask("Which tool?", { signal });
    expect(sent[0]).toMatchObject({
      messages: [{ role: "user", content: "Which tool?" }],
      tools: [{ type: "web_search_20250305", name: "web_search", max_uses: 3 }],
    });
    expect(sent[0]).not.toHaveProperty("system");
  });

  it("keeps an answer when only the search limit was reached", async () => {
    const { claude } = setup(
      200,
      reply([asked, found("https://g2.com/a"), asked, searchFailed("max_uses_exceeded"), text("Bolt.")]),
    );
    await expect(claude.ask("q", { signal })).resolves.toMatchObject({ text: "Bolt." });
  });

  it("does not accept an answer from memory because the search was down", async () => {
    const { claude } = setup(200, reply([asked, searchFailed("unavailable"), text("Bolt.")]));
    const error = await failure(claude.ask("q", { signal }));
    expect(error).toMatchObject({ kind: "unavailable", retryable: true });
    expect(error.costUsd).toBeGreaterThan(0);
  });

  it.each(["max_tokens", "refusal", "pause_turn"])("does not use a reply that ended with %s", async (reason) => {
    const { claude } = setup(200, reply([text("Try Bo")], reason));
    expect(await failure(claude.ask("q", { signal }))).toMatchObject({ kind: "unusable" });
  });

  it("does not use a reply without words after the search", async () => {
    const { claude } = setup(200, reply([text("Let me look."), asked, found("https://g2.com/a")]));
    expect(await failure(claude.ask("q", { signal }))).toMatchObject({ kind: "unusable" });
  });

  it.each([
    [429, "rate_limited"],
    [529, "unavailable"],
    [401, "rejected"],
    [400, "rejected"],
  ])("reads status %i as %s, and asks only once", async (status, kind) => {
    const { claude, sent } = setup(status, { type: "error", error: { type: "x", message: "x" } });
    expect(await failure(claude.ask("q", { signal }))).toMatchObject({ kind });
    expect(sent).toHaveLength(1);
  });

  it("reads a passed deadline as a timeout", async () => {
    const { claude } = setup(200, reply([text("Bolt.")]));
    expect(await failure(claude.ask("q", { signal: AbortSignal.abort() }))).toMatchObject({
      kind: "timeout",
    });
  });
});
