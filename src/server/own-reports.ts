import "server-only";
import { z } from "zod";
import { reportStatusSchema } from "@/lib/report-view";
import { readKey } from "./access";
import type { CallFunction } from "./database";
import { DEVICE_COOKIE, hashDevice, readCookie } from "./visitor";

const MOST = 50;

const ownReportsSchema = z.array(
  z.object({
    publicId: z.string(),
    name: z.string(),
    status: reportStatusSchema,
    createdAt: z.string(),
    /** This browser may read the paid part. A tracker includes it. */
    report: z.boolean(),
    tracker: z.boolean(),
    mentioned: z.number().nullable(),
    answered: z.number().nullable(),
  }),
);

export type OwnReport = z.infer<typeof ownReportsSchema>[number];

/**
 * What this browser started, bought, or opened with a private link. There are no accounts, so
 * this is how someone who closed the tab finds their way back.
 */
export async function getOwnReports(
  call: CallFunction,
  cookies: string | null,
  secret: string,
): Promise<OwnReport[]> {
  const deviceHash = hashDevice(readCookie(cookies, DEVICE_COOKIE), secret);
  const purchaseIds = [...(cookies ?? "").matchAll(/(?:^|;\s*)key_[\w-]{16}=([^;]*)/g)].flatMap(
    ([, key]) => readKey(key, secret) ?? [],
  );
  if (!deviceHash && purchaseIds.length === 0) return [];
  return ownReportsSchema.parse(
    await call("get_own_reports", {
      p_device_hash: deviceHash,
      p_purchase_ids: purchaseIds,
      p_limit: MOST,
    }),
  );
}
