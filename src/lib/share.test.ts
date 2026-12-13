import { describe, expect, it } from "vitest";
import { shareWords } from "./share";

const score = (mentionedCount: number, answeredCount: number, names: string[] = []) => ({
  mentionedCount,
  answeredCount,
  perModel: {},
  topSources: [],
  competitorShare: names.map((name) => ({ name, answers: 1, share: 0.2, perModel: {} })),
});

describe("shareWords", () => {
  it("says the score about the business by name", () => {
    expect(
      shareWords({ subject: "Tidemark", status: "done", score: score(2, 5, ["Matday", "Fernbook"]) }),
    ).toEqual({
      lead: "ChatGPT mentioned Tidemark in",
      marked: "2 of 5 answers",
      detail: "It named Matday and Fernbook too.",
    });
  });

  it("says who was named instead when the business was not", () => {
    expect(
      shareWords({ subject: "Tidemark", status: "done", score: score(0, 5, ["Matday"]) }),
    ).toEqual({
      lead: "ChatGPT did not mention Tidemark in any of 5 answers",
      marked: null,
      detail: "It named Matday instead.",
    });
  });

  it("asks the question while there is no score", () => {
    const words = { lead: "Does ChatGPT mention", marked: "Tidemark?", detail: null };
    expect(shareWords({ subject: "Tidemark", status: "running", score: null })).toEqual(words);
    expect(shareWords({ subject: "Tidemark", status: "failed", score: null })).toEqual(words);
  });

  it("shortens a very long name and counts the rest of the list", () => {
    const words = shareWords({
      subject: "N".repeat(80),
      status: "done",
      score: score(1, 5, ["A", "B", "C", "D", "E"]),
    });
    expect(words.lead.length).toBeLessThan(75);
    expect(words.lead).toContain("...");
    expect(words.detail).toBe("It named A, B, C and 2 others too.");
  });
});
