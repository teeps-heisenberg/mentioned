import "server-only";
import { headers } from "next/headers";
import { cache } from "react";
import { accessTo, viewerOf } from "./access";
import { getReport, PUBLIC_ID } from "./report-store";
import { viewReport } from "./report-view";
import { appServices } from "./services";

const read = cache(async (publicId: string, full: boolean) =>
  getReport((await appServices()).call, publicId, full),
);

/** The report as anyone with the link sees it. For titles and previews, whoever asks. */
export async function loadFreeView(publicId: string) {
  const report = PUBLIC_ID.test(publicId) ? await read(publicId, false) : null;
  return report && viewReport(report, { deviceHash: null, paid: false, tracker: false });
}

/** The report as this visitor may see it, and what they have paid for. */
export async function loadForVisitor(publicId: string) {
  if (!PUBLIC_ID.test(publicId)) return null;
  const { call, hashSecret } = await appServices();
  const viewer = viewerOf((await headers()).get("cookie"), publicId, hashSecret);
  const access = await accessTo(call, publicId, viewer, hashSecret);
  const report = await read(publicId, access.report);
  if (!report) return null;
  return {
    view: viewReport(report, {
      deviceHash: viewer.deviceHash,
      paid: access.report,
      tracker: access.tracker,
    }),
    access,
  };
}
