import { describe, expect, it } from "vitest";
import { scoreRun, type ScoredAnswer } from "./score";
import { teaserFacts } from "./teasers";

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

const page = (url: string) => ({ url, title: "" });

describe("teaserFacts", () => {
  it("compares you with the business named most", () => {
    const answers = [
      answer({ competitors: ["Bolt"], mentioned: true }),
      answer({ competitors: ["Bolt", "Nut"] }),
      answer({ competitors: ["Bolt"] }),
    ];
    expect(teaserFacts(scoreRun(answers), answers, "acme.com")).toContain(
      "Bolt was named in 3 of 3 answers. You were named in 1.",
    );
  });

  it("says none when you were not named at all", () => {
    const answers = [answer({ competitors: ["Bolt"] })];
    expect(teaserFacts(scoreRun(answers), answers, "acme.com")).toContain(
      "Bolt was named in 1 of 1 answers. You were named in none.",
    );
  });

  it("counts the different pages read and how many were yours", () => {
    const answers = [
      answer({ sources: [page("https://g2.com/a"), page("https://www.acme.com/pricing")] }),
      answer({ sources: [page("https://g2.com/a"), page("https://blog.acme.com/x")] }),
    ];
    expect(teaserFacts(scoreRun(answers), answers, "acme.com")).toContain(
      "ChatGPT read 3 pages to answer. 2 of them were yours.",
    );
  });

  it("says none of the pages were yours, and does not match a lookalike domain", () => {
    const answers = [answer({ sources: [page("https://notacme.com/"), page("https://g2.com/")] })];
    expect(teaserFacts(scoreRun(answers), answers, "acme.com")).toContain(
      "ChatGPT read 2 pages to answer. None of them was yours.",
    );
  });

  it("does not talk about your pages when you gave a description, not a website", () => {
    const answers = [answer({ sources: [page("https://g2.com/")] })];
    expect(teaserFacts(scoreRun(answers), answers, null)).toEqual([
      "ChatGPT read 1 page to answer.",
    ]);
  });

  it("states nothing when there is nothing stored", () => {
    expect(teaserFacts(scoreRun([]), [], "acme.com")).toEqual([]);
    const failed = [answer({ status: "error", mentioned: null })];
    expect(teaserFacts(scoreRun(failed), failed, "acme.com")).toEqual([]);
  });
});
