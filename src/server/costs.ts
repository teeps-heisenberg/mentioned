import "server-only";
import { z } from "zod";
import type { CallFunction } from "./database";

export const COST_DAYS = 30;
const REPORTS = 25;

const dollars = z.number();
const count = z.number().int();

const costsSchema = z.object({
  today: dollars,
  spent: dollars,
  sold: z.object({ report: count, tracker: count }),
  /** Subscriptions that are being paid for now. */
  trackers: count,
  runs: z.array(
    z.object({
      kind: z.enum(["free", "full", "check"]),
      finished: count,
      failed: count,
      average: dollars.nullable(),
      highest: dollars.nullable(),
      total: dollars,
    }),
  ),
  models: z.array(
    z.object({
      model: z.enum(["chatgpt", "claude", "gemini"]),
      asked: count,
      failed: count,
      searches: z.number(),
      average: dollars,
      total: dollars,
    }),
  ),
  reports: z.array(
    z.object({
      publicId: z.string(),
      name: z.string(),
      workedOn: z.string(),
      free: dollars,
      paid: dollars,
      bought: z.array(z.enum(["report", "tracker"])),
    }),
  ),
});

export type Costs = z.infer<typeof costsSchema>;

/** What the models cost and what was sold in the last 30 days. */
export async function getCosts(call: CallFunction): Promise<Costs> {
  return costsSchema.parse(await call("get_costs", { p_days: COST_DAYS, p_reports: REPORTS }));
}
