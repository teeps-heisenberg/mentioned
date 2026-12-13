import { describe, expect, it } from "vitest";
import { listNames, longDate, numberWord, ordinal } from "./words";

describe("words", () => {
  it.each([
    [["A"], "A"],
    [["A", "B"], "A and B"],
    [["A", "B", "C"], "A, B and C"],
    [["A", "B", "C", "D"], "A, B, C and D"],
    [["A", "B", "C", "D", "E"], "A, B, C and 2 others"],
  ])("lists %j", (names, expected) => {
    expect(listNames(names, 3)).toBe(expected);
  });

  it("falls back to figures", () => {
    expect([ordinal(2), ordinal(12), numberWord(5), numberWord(20)]).toEqual([
      "second",
      "at number 12",
      "five",
      "20",
    ]);
  });

  it("prints the same day everywhere", () => {
    expect(longDate("2026-12-13T23:59:00+00:00")).toBe("13 December 2026");
  });
});
