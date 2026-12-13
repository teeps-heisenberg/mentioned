import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
import { getReport } from "./report-store";
import { viewReport } from "./report-view";
import { appServices } from "./services";
import { DEVICE_COOKIE, hashDevice } from "./visitor";

/** The report as this visitor may see it, read once per request. */
export const loadView = cache(async (publicId: string) => {
  const { call, hashSecret } = await appServices();
  const report = await getReport(call, publicId);
  if (!report) return null;
  const token = (await cookies()).get(DEVICE_COOKIE)?.value;
  return viewReport(report, hashDevice(token, hashSecret));
});
