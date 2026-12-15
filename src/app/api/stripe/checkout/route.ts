import { z } from "zod";
import { entitlementFor, ownSubscription } from "@/lib/entitlement-rules";
import { viewerOf } from "@/server/access";
import { AppError } from "@/server/errors";
import { getPurchases } from "@/server/purchase-store";
import { getReport } from "@/server/report-store";
import { route } from "@/server/route";
import { appServices } from "@/server/services";
import { identify, newVisitorCookie } from "@/server/visitor";
import { canStartPaidWork, reportNotFound, reportParams } from "../../audits/shared";

const PAGES_PER_DAY = 20;

/** Names what is bought and never what it costs. The price comes from our own settings. */
const body = reportParams.extend({
  product: z.enum(["report", "tracker"]),
  visitId: z.string().max(100).nullable(),
});

export const POST = route(
  { body },
  async ({ request, body: { publicId, product, visitId } }) => {
    const { call, hashSecret, payments, dailyBudget } = await appServices();
    const report = await getReport(call, publicId, false);
    if (!report) throw reportNotFound();
    if (report.status !== "done" || report.isSample) {
      throw new AppError("not_ready", "This report cannot be bought yet. Wait for it to finish.");
    }

    // Someone who came by a shared link has no cookie yet. What they buy must be theirs to open.
    const viewer = viewerOf(request.headers.get("cookie"), publicId, hashSecret);
    const fresh = viewer.deviceHash ? null : newVisitorCookie(hashSecret);
    const deviceHash = viewer.deviceHash ?? fresh?.deviceHash ?? "";

    const purchases = await getPurchases(call, publicId);
    if (entitlementFor(purchases, viewer)[product]) {
      throw new AppError("already_bought", "You already have this. Refresh the page to see it.");
    }
    // Their card failed. A second subscription would charge them twice once it works again.
    if (product === "tracker" && ownSubscription(purchases, viewer)) {
      throw new AppError(
        "already_bought",
        "You already have the tracker, but its last payment did not go through. Update your card instead.",
      );
    }

    const { ipHash } = identify(request, hashSecret);
    const allowed = await call("hit_rate_limit", {
      p_key: `checkout:${ipHash}`,
      p_max: PAGES_PER_DAY,
    });
    if (allowed !== true) {
      throw new AppError(
        "rate_limited",
        "You have opened the payment page many times today. Please try again after midnight UTC.",
      );
    }
    if (!(await canStartPaidWork(call, dailyBudget))) {
      throw new AppError(
        "budget_reached",
        "We have made all the full reports we can for today. You have not been charged. Please come back after midnight UTC.",
      );
    }

    const url = await payments.startCheckout({
      auditId: report.id,
      publicId,
      product,
      deviceHash,
      visitId,
    });
    return Response.json({ url }, { headers: fresh ? { "set-cookie": fresh.cookie } : {} });
  },
);
