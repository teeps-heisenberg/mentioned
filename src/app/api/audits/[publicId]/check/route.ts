import { accessTo, viewerOf } from "@/server/access";
import { AppError } from "@/server/errors";
import { checkNow } from "@/server/report-store";
import { route } from "@/server/route";
import { appServices } from "@/server/services";
import { canStartPaidWork, reportNotFound, reportParams } from "../../shared";

/** Asks the same 20 questions again, today, for someone whose tracker is active. */
export const POST = route({ params: reportParams }, async ({ request, params: { publicId } }) => {
  const { call, hashSecret, dailyBudget } = await appServices();
  const viewer = viewerOf(request.headers.get("cookie"), publicId, hashSecret);
  const { tracker } = await accessTo(call, publicId, viewer, hashSecret);
  if (!tracker) throw new AppError("not_entitled", "Checking again is part of the tracker.");

  if (!(await canStartPaidWork(call, dailyBudget))) {
    throw new AppError(
      "budget_reached",
      "We have run all the checks we can for today. Please try again after midnight UTC.",
    );
  }

  const result = await checkNow(call, publicId);
  if (result === "not_found") throw reportNotFound();
  if (result === "rate_limited") {
    throw new AppError(
      "rate_limited",
      "You have checked again today. The next one can start after midnight UTC.",
    );
  }
  if (result === "not_allowed") {
    throw new AppError("not_ready", "This report is being checked right now. Refresh the page.");
  }
  return Response.json({ publicId });
});
