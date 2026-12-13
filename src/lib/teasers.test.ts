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

  it("counts the different pages found and how many are on your site", () => {
    const answers = [
      answer({ sources: [page("https://g2.com/a"), page("https://www.acme.com/pricing")] }),
      answer({ sources: [page("https://g2.com/a"), page("https://blog.acme.com/x")] }),
    ];
    expect(teaserFacts(scoreRun(answers), answers, "acme.com")).toContain(
      "ChatGPT's searches found 3 pages. 2 of them are on acme.com.",
    );
  });

  it("says none of the pages are on your site, and does not match a lookalike domain", () => {
    const answers = [answer({ sources: [page("https://notacme.com/"), page("https://g2.com/")] })];
    expect(teaserFacts(scoreRun(answers), answers, "acme.com")).toContain(
      "ChatGPT's searches found 2 pages. None of them is on acme.com.",
    );
  });

  it("does not talk about your pages when you gave a description, not a website", () => {
    const answers = [answer({ sources: [page("https://g2.com/")] })];
    expect(teaserFacts(scoreRun(answers), answers, null)).toEqual([
      "ChatGPT's searches found 1 page.",
    ]);
  });

  it("states nothing when there is nothing stored", () => {
    expect(teaserFacts(scoreRun([]), [], "acme.com")).toEqual([]);
    const failed = [answer({ status: "error", mentioned: null })];
    expect(teaserFacts(scoreRun(failed), failed, "acme.com")).toEqual([]);
  });
});
