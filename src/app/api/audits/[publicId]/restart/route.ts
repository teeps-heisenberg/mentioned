import { z } from "zod";
import { AppError } from "@/server/errors";
import { restartAudit } from "@/server/report-store";
import { MAX_FREE_RUNS } from "@/server/report-view";
import { route } from "@/server/route";
import { appServices } from "@/server/services";
import { identify } from "@/server/visitor";
import { budgetReached, businessDescription, reportNotFound, reportParams } from "../../shared";

const body = z.object({ description: businessDescription.nullable() });

/** Runs a report again: after a failure, or with the owner's own description of the business. */
export const POST = route(
  { params: reportParams, body },
  async ({ request, params: { publicId }, body: { description } }) => {
    const { call, hashSecret, dailyBudget } = await appServices();
    const { deviceHash } = identify(request, hashSecret);
    const result = await restartAudit(call, {
      publicId,
      deviceHash: deviceHash ?? "",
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
