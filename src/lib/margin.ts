import { PRICE_USD } from "./products";

/** What each kind of run costs on average, in US dollars. `null` when none has finished yet. */
export type AverageCosts = { free: number | null; full: number | null; check: number | null };

export type Margin = { name: string; price: number; cost: number | null; left: number | null };

const CHECKS_A_MONTH = 52 / 12;
const DAYS_A_MONTH = 365 / 12;

/**
 * What is left of each price once the models are paid. A tracker is a normal month, not the first
 * one, which also makes the full report. The last line is the most a subscriber can use.
 */
export function margins({ free, full, check }: AverageCosts): Margin[] {
  const report = free === null || full === null ? null : free + full;
  const weekly = check === null ? null : check * CHECKS_A_MONTH;
  const daily = check === null ? null : check * (CHECKS_A_MONTH + DAYS_A_MONTH);
  return [
    margin("Full report, with its free check", PRICE_USD.report, report),
    margin("Tracker, checked every week", PRICE_USD.tracker, weekly),
    margin("Tracker, also checked by hand every day", PRICE_USD.tracker, daily),
  ];
}

/** How many free checks the rest of one sold report pays for. */
export function freeChecksPaidFor({ free, full }: AverageCosts): number | null {
  if (!free || full === null) return null;
  return Math.max(0, Math.floor((PRICE_USD.report - free - full) / free));
}

function margin(name: string, price: number, cost: number | null): Margin {
  return { name, price, cost, left: cost === null ? null : price - cost };
}
