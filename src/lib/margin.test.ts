import { describe, expect, it } from "vitest";
import { freeChecksPaidFor, margins } from "./margin";

const named = (name: string, costs: Parameters<typeof margins>[0]) =>
  margins(costs).find((sale) => sale.name.startsWith(name));

describe("margins", () => {
  it("counts the free check into what a full report costs", () => {
    const report = named("Full report", { free: 0.25, full: 1.75, check: null });
    expect(report).toMatchObject({ price: 19, cost: 2, left: 17 });
  });

  it("charges a tracker for four and a third checks a month", () => {
    const tracker = named("Tracker, checked every week", { free: 0.25, full: 1.75, check: 1.5 });
    expect(tracker?.cost).toBeCloseTo(6.5);
    expect(tracker?.left).toBeCloseTo(22.5);
  });

  it("shows a loss when a subscriber checks again every day", () => {
    const daily = named("Tracker, also checked", { free: 0.25, full: 1.75, check: 1.5 });
    expect(daily?.cost).toBeCloseTo(6.5 + 1.5 * (365 / 12));
    expect(daily?.left).toBeLessThan(0);
  });

  it("does not guess when nothing has been measured", () => {
    for (const sale of margins({ free: 0.25, full: null, check: null })) {
      expect(sale).toMatchObject({ cost: null, left: null });
    }
  });
});

describe("freeChecksPaidFor", () => {
  it("says how many free checks one sold report covers", () => {
    expect(freeChecksPaidFor({ free: 0.25, full: 1.75, check: null })).toBe(68);
  });

  it("is zero when a report is sold at a loss", () => {
    expect(freeChecksPaidFor({ free: 0.25, full: 30, check: null })).toBe(0);
  });

  it("says nothing when it is not known, or when free checks cost nothing", () => {
    expect(freeChecksPaidFor({ free: null, full: 1, check: null })).toBeNull();
    expect(freeChecksPaidFor({ free: 0, full: 1, check: null })).toBeNull();
  });
});
