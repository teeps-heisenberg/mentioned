import { z } from "zod";
import type { CallFunction } from "@/server/database";
import { AppError } from "@/server/errors";
import { hasBudgetLeft, PUBLIC_ID } from "@/server/report-store";

export const reportParams = z.object({ publicId: z.string().regex(PUBLIC_ID) });

/** A business in its owner's words. */
export const businessDescription = z.object({
  name: z.string().trim().min(1).max(80),
  description: z.string().trim().min(10).max(1_000),
});

/**
 * A payment in test mode costs the buyer nothing and us a real report, so paid work needs a limit
 * too. It is twice the one for free checks, so those can never use up what a buyer needs.
 */
export const canStartPaidWork = (call: CallFunction, dailyBudget: number) =>
  hasBudgetLeft(call, dailyBudget * 2);

export function budgetReached() {
  return new AppError(
    "budget_reached",
    "We have run all the free checks we can for today. Please come back after midnight UTC.",
  );
}

export function reportNotFound() {
  return new AppError("not_found", "We could not find that report.");
}
