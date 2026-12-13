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

export const callSupabase: CallFunction = async (name, args) => {
  const { data, error } = await supabaseAdmin().rpc(name, args);
  if (error) throw new DatabaseError(name, new Error(`${error.code}: ${error.message}`));
  return data as unknown;
};
