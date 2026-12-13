import { describe, expect, it } from "vitest";
import { changeWords, shareOf } from "./trend";

const check = (mentionedCount: number, answeredCount = 60) => ({
  startedAt: "2026-12-13T10:00:00Z",
  mentionedCount,
  answeredCount,
});

describe("changeWords", () => {
  it("says nothing until there are two checks", () => {
    expect(changeWords([])).toBeNull();
    expect(changeWords([check(5)])).toBeNull();
  });

  it.each([
    [21, 28, "Up from 21 of 60 to 28 of 60 answers since the check before."],
    [28, 21, "Down from 28 of 60 to 21 of 60 answers since the check before."],
    [28, 28, "The same as the check before: 28 of 60 answers."],
  ])("compares the last two: %i, then %i", (before, now, words) => {
    expect(changeWords([check(60), check(before), check(now)])).toBe(words);
  });

  it("compares shares and not counts when an assistant did not answer", () => {
    expect(changeWords([check(20), check(16, 40)])).toBe(
      "Up from 20 of 60 to 16 of 40 answers since the check before. Fewer answers could be checked one of those times, so compare with care.",
    );
  });

  it("does not worry the reader about one failed answer", () => {
    expect(changeWords([check(20), check(30, 59)])).not.toContain("care");
  });

  it("never divides by nothing", () => {
    expect(shareOf(check(0, 0))).toBe(0);
  });
});
