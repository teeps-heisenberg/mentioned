import "server-only";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import type { CallFunction } from "./database";

/** What a Supabase project has before our first migration. */
const SUPABASE_BASICS = `
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;
  grant usage on schema public to anon, authenticated, service_role;
  create schema auth;
  grant usage on schema auth to anon, authenticated, service_role;
  create table auth.users (id uuid primary key);
  create function auth.uid() returns uuid language sql stable
    as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  -- What older Supabase projects do. The migrations must be safe even so.
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
`;

/**
 * A real Postgres inside this process with the real migrations applied. For tests and the local
 * demo only: it is empty at every start and is never part of a production build.
 */
export async function createLocalDatabase(): Promise<{ db: PGlite; call: CallFunction }> {
  const db = new PGlite();
  await db.exec(SUPABASE_BASICS);
  const folder = join(process.cwd(), "supabase", "migrations");
  for (const file of readdirSync(folder).sort()) {
    await db.exec(readFileSync(join(folder, file), "utf8"));
  }

  const call: CallFunction = async (name, args) => {
    const names = Object.keys(args);
    const list = names.map((arg, index) => `${arg} => $${index + 1}`).join(", ");
    const result = await db.query<{ value: unknown }>(
      `select public.${name}(${list}) as value`,
      Object.values(args),
    );
    return result.rows[0]?.value ?? null;
  };
  return { db, call };
}
