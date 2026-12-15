import { same } from "@/server/admin";
import { runAudit } from "@/server/audit-runner";
import { cronEnv } from "@/server/env";
import { AppError } from "@/server/errors";
import { logger } from "@/server/logger";
import { syncPayments } from "@/server/payment-sync";
import { startDueChecks } from "@/server/report-store";
import { route } from "@/server/route";
import { appServices, type AppServices } from "@/server/services";

export const maxDuration = 300;

/** As many as fit in one call. See docs/ARCHITECTURE.md for what comes after that. */
const REPORTS_PER_CALL = 2;
/** No new question after this, so what is in flight is saved before the request ends at 300 s. */
const WORK_FOR_MS = 240_000;

/**
 * Vercel calls this once a day. It can call twice, or miss a day, so what is due is decided in
 * the database and a second call finds nothing new to start.
 */
export const GET = route({}, async ({ request, requestId }) => {
  if (!same(request.headers.get("authorization") ?? "", `Bearer ${cronEnv().CRON_SECRET}`)) {
    throw new AppError("unauthorized", "This address is for our own daily call.");
  }
  const started = performance.now();
  const services = await appServices();
  // First, so that a tracker whose end we did not hear about is not checked again.
  const corrected = await comparePayments(services);
  const due = await startDueChecks(services.call, REPORTS_PER_CALL);
  logger.info("daily_checks", { requestId, count: due.length, corrected });
  const stopAfterMs = WORK_FOR_MS - (performance.now() - started);
  await Promise.all(due.map((publicId) => runAudit(publicId, services, { requestId, stopAfterMs })));
  return Response.json({ checked: due.length }, { headers: { "cache-control": "no-store" } });
});

async function comparePayments(services: AppServices): Promise<number> {
  try {
    return await syncPayments(services);
  } catch (error) {
    // Without Stripe's keys there is nothing to compare. The checks still have to run.
    logger.error("payments_not_compared", { error });
    return 0;
  }
}
