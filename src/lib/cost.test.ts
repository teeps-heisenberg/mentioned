import { describe, expect, it } from "vitest";
import { costUsd, type Price } from "./cost";

const price: Price = { inputPerMillion: 0.1, outputPerMillion: 0.5, perThousandSearches: 10 };

describe("costUsd", () => {
  it("adds tokens in, tokens out and searches", () => {
    const usage = { tokensIn: 1_000_000, tokensOut: 2_000_000, searches: 3 };
    expect(costUsd(usage, price)).toBeCloseTo(0.1 + 1 + 0.03, 10);
  });

  it("is zero for no use", () => {
    expect(costUsd({ tokensIn: 0, tokensOut: 0, searches: 0 }, price)).toBe(0);
  });

  it("keeps fractions of a cent, rounded to what the database stores", () => {
    expect(costUsd({ tokensIn: 1234, tokensOut: 567, searches: 0 }, price)).toBe(0.000407);
  });
});
