import { after } from "next/server";
import { runAudit } from "@/server/audit-runner";
import { reportStream } from "@/server/report-stream";
import { getReport } from "@/server/report-store";
import { viewReport } from "@/server/report-view";
import { route } from "@/server/route";
import { appServices } from "@/server/services";
import { identify } from "@/server/visitor";
import { reportNotFound, reportParams } from "../../shared";

export const maxDuration = 300;

/** Sends a report as it is being made, and makes it if nobody else is. */
export const GET = route(
  { params: reportParams },
  async ({ request, requestId, params: { publicId } }) => {
    const services = await appServices();
    const { deviceHash } = identify(request, services.hashSecret);
    const load = async () => {
      const report = await getReport(services.call, publicId);
      return report && viewReport(report, deviceHash);
    };
    if (!(await load())) throw reportNotFound();

    const work = () => runAudit(publicId, services, { requestId });
    // Work that has started is finished even if this visitor closes the page.
    let latest: Promise<void> = Promise.resolve();
    after(() => latest);

    const stream = reportStream({ load, work: () => (latest = work()), requestId });
    return new Response(stream, {
      headers: {
        "content-type": "text/event-stream; charset=utf-8",
        "cache-control": "no-store, no-transform",
        "x-accel-buffering": "no",
      },
    });
  },
);
