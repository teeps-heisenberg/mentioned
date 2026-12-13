import { z } from "zod";
import { accessTo, viewerOf } from "@/server/access";
import { AppError } from "@/server/errors";
import { restartAudit, resumeRun } from "@/server/report-store";
import { MAX_FREE_RUNS } from "@/server/report-view";
import { route } from "@/server/route";
import { appServices } from "@/server/services";
import { budgetReached, businessDescription, reportNotFound, reportParams } from "../../shared";

const RESUMES_PER_DAY = 5;

const body = z.object({ description: businessDescription.nullable() });

/**
 * Runs a report again: after a failure, or with the owner's own description of the business. For
 * a buyer it goes on with the paid run instead, and asks only what is missing.
 */
export const POST = route(
  { params: reportParams, body },
  async ({ request, params: { publicId }, body: { description } }) => {
    const { call, hashSecret, dailyBudget } = await appServices();
    const viewer = viewerOf(request.headers.get("cookie"), publicId, hashSecret);
    const { report: paid } = await accessTo(call, publicId, viewer, hashSecret);
    if (paid && !description) {
      const resumed = await resumeRun(call, publicId, RESUMES_PER_DAY);
      if (resumed === "rate_limited") {
        throw new AppError("rate_limited", "You have tried this a few times today. Please try again tomorrow.");
      }
      if (resumed !== "resumed") throw new AppError("not_ready", "There is nothing left to check.");
      return Response.json({ publicId });
    }
    const result = await restartAudit(call, {
      publicId,
      deviceHash: viewer.deviceHash ?? "",
      description,
      maxRuns: MAX_FREE_RUNS,
      dailyBudget,
    });
    if (result === "not_found") throw reportNotFound();
    if (result === "budget_reached") throw budgetReached();
    if (result === "not_allowed") {
      throw new AppError("not_entitled", "This report cannot be run again. Start a new one instead.");
    }
    return Response.json({ publicId });
  },
);
