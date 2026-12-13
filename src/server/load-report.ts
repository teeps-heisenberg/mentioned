import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
import { entitlementFor } from "@/lib/entitlement-rules";
import { getPurchases } from "./purchase-store";
import { getReport } from "./report-store";
import { viewReport } from "./report-view";
import { appServices } from "./services";
import { DEVICE_COOKIE, hashDevice } from "./visitor";

/** The report as this visitor may see it, read once per request. */
export const loadView = cache(async (publicId: string) => {
  const { call, hashSecret } = await appServices();
  const report = await getReport(call, publicId);
  if (!report) return null;
  return viewReport(report, await deviceHash(hashSecret));
});

/** What this visitor has paid for on one report. */
export async function loadAccess(publicId: string) {
  const { call, hashSecret } = await appServices();
  return entitlementFor(await getPurchases(call, publicId), {
    deviceHash: await deviceHash(hashSecret),
    linkPurchaseId: null,
  });
}

async function deviceHash(secret: string) {
  return hashDevice((await cookies()).get(DEVICE_COOKIE)?.value, secret);
}
