import { same } from "@/server/admin";
import { runAudit } from "@/server/audit-runner";
import { cronEnv } from "@/server/env";
import { AppError } from "@/server/errors";
import { logger } from "@/server/logger";
import { startDueChecks } from "@/server/report-store";
import { route } from "@/server/route";
import { appServices } from "@/server/services";

export const maxDuration = 300;

/** As many as fit in one call. See docs/ARCHITECTURE.md for what comes after that. */
const REPORTS_PER_CALL = 2;

/**
 * Vercel calls this once a day. It can call twice, or miss a day, so what is due is decided in
 * the database and a second call finds nothing new to start.
 */
export const GET = route({}, async ({ request, requestId }) => {
  if (!same(request.headers.get("authorization") ?? "", `Bearer ${cronEnv().CRON_SECRET}`)) {
    throw new AppError("unauthorized", "This address is for our own daily call.");
  }
  const services = await appServices();
  const due = await startDueChecks(services.call, REPORTS_PER_CALL);
  logger.info("daily_checks", { requestId, count: due.length });
  await Promise.all(due.map((publicId) => runAudit(publicId, services, { requestId })));
  return Response.json({ checked: due.length }, { headers: { "cache-control": "no-store" } });
});
