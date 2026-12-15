import { z } from "zod";
import { AppError } from "@/server/errors";
import { PUBLIC_ID } from "@/server/report-store";

export const reportParams = z.object({ publicId: z.string().regex(PUBLIC_ID) });

/** A business in its owner's words. */
export const businessDescription = z.object({
  name: z.string().trim().min(1).max(80),
  description: z.string().trim().min(10).max(1_000),
});

export function budgetReached() {
  return new AppError(
    "budget_reached",
    "We have run all the free checks we can for today. Please come back after midnight UTC.",
  );
}

export function reportNotFound() {
  return new AppError("not_found", "We could not find that report.");
}
