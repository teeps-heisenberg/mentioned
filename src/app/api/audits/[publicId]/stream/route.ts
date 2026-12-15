import { after } from "next/server";
import { accessTo, viewerOf } from "@/server/access";
import { runAudit } from "@/server/audit-runner";
import { reportStream } from "@/server/report-stream";
import { getReport } from "@/server/report-store";
import { viewReport } from "@/server/report-view";
import { route } from "@/server/route";
import { appServices } from "@/server/services";
import { reportNotFound, reportParams } from "../../shared";

export const maxDuration = 300;

/** Sends a report as it is being made, and makes it if nobody else is. */
export const GET = route(
  { params: reportParams },
  async ({ request, requestId, params: { publicId } }) => {
    const services = await appServices();
    const { call, hashSecret } = services;
    const viewer = viewerOf(request.headers.get("cookie"), publicId, hashSecret);
    const { report: paid, tracker } = await accessTo(call, publicId, viewer, hashSecret);
    const load = async () => {
      const report = await getReport(call, publicId, paid);
      return report && viewReport(report, { deviceHash: viewer.deviceHash, paid, tracker });
    };
    if (!(await load())) throw reportNotFound();

    const work = (stopAfterMs: number) => runAudit(publicId, services, { requestId, stopAfterMs });
    // Work that has started is finished even if this visitor closes the page.
    let latest: Promise<void> = Promise.resolve();
    after(() => latest);

    const stream = reportStream({ load, work: (leftMs) => (latest = work(leftMs)), requestId });
    return new Response(stream, {
      headers: {
        "content-type": "text/event-stream; charset=utf-8",
        "cache-control": "no-store, no-transform",
        "x-accel-buffering": "no",
      },
    });
  },
);
