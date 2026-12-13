import { describe, expect, it } from "vitest";
import { cleanEvent, referrerType } from "./analytics-rules";

describe("cleanEvent", () => {
  const captured = {
    uuid: "1",
    event: "score_viewed",
    properties: {
      token: "t",
      distinct_id: "d",
      $session_id: "s",
      $browser: "Chrome",
      mentioned: 2,
      answered: 5,
      $current_url: "https://mentioned.example/r/secret-id",
      $pathname: "/r/secret-id",
      $referrer: "https://mentioned.example/r/secret-id",
      $title: "Tidemark in ChatGPT's answers",
      $some_future_property: "secret-id",
    },
    $set: { $current_url: "https://mentioned.example/r/secret-id" },
    $set_once: { $initial_current_url: "https://mentioned.example/r/secret-id" },
  };

  it("keeps what we chose to send", () => {
    expect(cleanEvent(captured)?.properties).toEqual({
      token: "t",
      distinct_id: "d",
      $session_id: "s",
      $browser: "Chrome",
      mentioned: 2,
      answered: 5,
    });
  });

  it("never lets a report link or a business name out, wherever it was put", () => {
    const sent = JSON.stringify(cleanEvent(captured));
    expect(sent).not.toContain("secret-id");
    expect(sent).not.toContain("Tidemark");
  });

  it("drops events that are not ours", () => {
    expect(cleanEvent({ ...captured, event: "$autocapture" })).toBeNull();
    expect(cleanEvent(null)).toBeNull();
  });
});

describe("referrerType", () => {
  const own = "mentioned.example";
  it.each([
    ["", "direct"],
    ["not a url", "direct"],
    ["https://mentioned.example/r/x", "internal"],
    ["https://www.google.co.uk/", "search"],
    ["https://duckduckgo.com/", "search"],
    ["https://chatgpt.com/", "assistant"],
    ["https://www.perplexity.ai/search", "assistant"],
    ["https://t.co/abc", "social"],
    ["https://www.linkedin.com/feed", "social"],
    ["https://notgoogle.com/", "other"],
    ["https://google.com.evil.example/", "other"],
  ])("%s is %s", (referrer, type) => {
    expect(referrerType(referrer, own)).toBe(type);
  });
});
