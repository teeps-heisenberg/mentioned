import { describe, expect, it } from "vitest";
import { scoreRun, type ScoredAnswer } from "./score";

function answer(overrides: Partial<ScoredAnswer> = {}): ScoredAnswer {
  return {
    model: "chatgpt",
    status: "ok",
    mentioned: false,
    competitors: [],
    sources: [],
    ...overrides,
  };
}

describe("scoreRun", () => {
  it("leaves failed answers out of the count", () => {
    const score = scoreRun([
      answer({ mentioned: true }),
      answer(),
      answer({ status: "error", mentioned: null }),
    ]);
    expect(score.mentionedCount).toBe(1);
    expect(score.answeredCount).toBe(2);
  });

  it("gives no result, not zero, when nothing could be checked", () => {
    const score = scoreRun([answer({ status: "error", mentioned: null })]);
    expect(score.answeredCount).toBe(0);
    expect(score.perModel).toEqual({ chatgpt: { mentioned: 0, answered: 0 } });
    expect(score.competitorShare).toEqual([]);
  });

  it("counts each model on its own", () => {
    const score = scoreRun([
      answer({ mentioned: true }),
      answer({ model: "claude" }),
      answer({ model: "claude", mentioned: true }),
      answer({ model: "gemini", status: "error", mentioned: null }),
    ]);
    expect(score.perModel).toEqual({
      chatgpt: { mentioned: 1, answered: 1 },
      claude: { mentioned: 1, answered: 2 },
      gemini: { mentioned: 0, answered: 0 },
    });
  });

  it("shares each competitor over the answers that worked, per model too", () => {
    const score = scoreRun([
      answer({ competitors: ["Bolt", "Nut"] }),
      answer({ competitors: ["BOLT"], model: "claude" }),
      answer(),
      answer({ status: "error", mentioned: null, competitors: ["Bolt"] }),
    ]);
    expect(score.competitorShare).toEqual([
      { name: "Bolt", answers: 2, share: 2 / 3, perModel: { chatgpt: 1, claude: 1 } },
      { name: "Nut", answers: 1, share: 1 / 3, perModel: { chatgpt: 1 } },
    ]);
  });

  it("counts a competitor once per answer", () => {
    const score = scoreRun([answer({ competitors: ["Big Bolt", "BigBolt"] })]);
    expect(score.competitorShare[0]?.answers).toBe(1);
  });

  it("keeps the order of first appearance when there is a tie", () => {
    const score = scoreRun([
      answer({ competitors: ["Zed", "Ace"] }),
      answer({ competitors: ["Ace", "Zed"] }),
    ]);
    expect(score.competitorShare.map((entry) => entry.name)).toEqual(["Zed", "Ace"]);
  });

  it("ranks sources by how many answers used them", () => {
    const score = scoreRun([
      answer({
        sources: [
          { url: "https://www.g2.com/a", title: "A" },
          { url: "https://g2.com/b", title: "B" },
          { url: "https://blog.example.com/x", title: "X" },
        ],
      }),
      answer({ sources: [{ url: "https://g2.com/a", title: "A" }] }),
    ]);
    expect(score.topSources).toEqual([
      { domain: "g2.com", answers: 2 },
      { domain: "blog.example.com", answers: 1 },
    ]);
  });

  it("ignores a source with an address we cannot read", () => {
    expect(scoreRun([answer({ sources: [{ url: "nope", title: "" }] })]).topSources).toEqual([]);
  });
});
