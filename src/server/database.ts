import "server-only";
import { supabaseAdmin } from "./supabase-admin";

/**
 * Calls one of our SQL functions by name. Everything the server does to a report goes through
 * this, so tests and the local demo run the same SQL on a local Postgres.
 */
export type CallFunction = (name: string, args: Record<string, unknown>) => Promise<unknown>;

export class DatabaseError extends Error {
  constructor(name: string, cause: unknown) {
    super(`Database function ${name} failed`, { cause });
    this.name = "DatabaseError";
  }
}

/** These only read, so asking twice is safe. Anything that saves is asked once. */
const READS = new Set([
  "budget_left",
  "get_report",
  "get_purchases",
  "get_costs",
  "get_messages",
  "get_own_reports",
  "get_payment_records",
]);
/** A read takes a fraction of a second. One that takes this long has usually stalled. */
const FIRST_READ_MS = 3_000;

export const callSupabase: CallFunction = async (name, args) => {
  const ask = () => supabaseAdmin().rpc(name, args);
  let { data, error } = READS.has(name)
    ? await ask().abortSignal(AbortSignal.timeout(FIRST_READ_MS))
    : await ask();
  // No code means there was no answer from the database at all.
  if (error && !error.code && READS.has(name)) ({ data, error } = await ask());
  if (error) throw new DatabaseError(name, new Error(`${error.code}: ${error.message}`));
  return data as unknown;
};
