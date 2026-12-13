import { describe, expect, it } from "vitest";
import { createGemini } from "./google";
import { ProviderError } from "./types";

const reply = (text: string | null, finishReason = "STOP") => ({
  candidates: [{ content: { role: "model", parts: text === null ? [] : [{ text }] }, finishReason }],
  usageMetadata: { promptTokenCount: 1_000, candidatesTokenCount: 600, thoughtsTokenCount: 400 },
});

/** The real SDK with only the network replaced. Remembers what was sent. */
function setup(status: number, body: unknown) {
  const sent: { url: string; body: Record<string, unknown> }[] = [];
  const gemini = createGemini({
    apiKey: "test",
    fetch: async (url, init) => {
      init?.signal?.throwIfAborted();
      sent.push({ url: String(url), body: JSON.parse(String(init?.body)) });
      return Response.json(body, { status });
    },
  });
  return { gemini, sent };
}

const signal = AbortSignal.timeout(5_000);

async function failure(promise: Promise<unknown>): Promise<ProviderError> {
  const error = await promise.catch((thrown: unknown) => thrown);
  if (error instanceof ProviderError) return error;
  throw new Error("Expected a ProviderError");
}

describe("asking Gemini", () => {
  it("returns the text and counts thinking as output", async () => {
    const { gemini } = setup(200, reply("Try Bolt."));
    await expect(gemini.ask("Which tool?", { signal })).resolves.toEqual({
      text: "Try Bolt.",
      sources: [],
      usage: { tokensIn: 1_000, tokensOut: 1_000, searches: 0 },
      costUsd: 0.0028,
    });
  });

  it("sends the question alone and never turns on Google Search", async () => {
    const { gemini, sent } = setup(200, reply("Try Bolt."));
    await gemini.ask("Which tool?", { signal });
    expect(sent[0]?.url).toContain("gemini-3.5-flash-lite:generateContent");
    expect(sent[0]?.url).not.toContain("test");
    expect(sent[0]?.body).toMatchObject({ contents: [{ parts: [{ text: "Which tool?" }] }] });
    expect(sent[0]?.body).not.toHaveProperty("tools");
    expect(sent[0]?.body).not.toHaveProperty("systemInstruction");
  });

  it.each([
    ["cut off", reply("Try Bo", "MAX_TOKENS")],
    ["blocked", reply(null, "SAFETY")],
    ["empty", reply("  ")],
    ["missing", { promptFeedback: { blockReason: "OTHER" } }],
  ])("does not use a reply that is %s", async (_name, body) => {
    const { gemini } = setup(200, body);
    expect(await failure(gemini.ask("q", { signal }))).toMatchObject({ kind: "unusable" });
  });

  it.each([
    [429, "rate_limited"],
    [503, "unavailable"],
    [403, "rejected"],
  ])("reads status %i as %s, and asks only once", async (status, kind) => {
    const { gemini, sent } = setup(status, { error: { code: status, message: "x", status: "X" } });
    expect(await failure(gemini.ask("q", { signal }))).toMatchObject({ kind });
    expect(sent).toHaveLength(1);
  });

  it("reads a passed deadline as a timeout", async () => {
    const { gemini } = setup(200, reply("Bolt."));
    expect(await failure(gemini.ask("q", { signal: AbortSignal.abort() }))).toMatchObject({
      kind: "timeout",
    });
  });
});
