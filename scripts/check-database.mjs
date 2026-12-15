// Checks the hosted Supabase project: every table is there for the server, and the publishable
// key can neither read nor write any of them. Prints table names and results, never a key.
//
// Abdullah runs this himself after applying the migrations: npm run check:database
// It reads the three variables in NAMES from the shell and opens no env file.
import { createClient } from "@supabase/supabase-js";

const TABLES = [
  ["audits", "id"],
  ["questions", "id"],
  ["runs", "id"],
  ["answers", "id"],
  ["scores", "run_id"],
  ["fix_lists", "run_id"],
  ["messages", "id"],
  ["purchases", "id"],
  ["stripe_events", "event_id"],
  ["rate_limits", "key"],
];

const NAMES = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
  "SUPABASE_SECRET_KEY",
];
const missing = NAMES.filter((name) => !process.env[name]);
if (missing.length > 0) {
  console.error(`These variables are not set: ${missing.join(", ")}`);
  process.exit(1);
}

const [url, publishableKey, secretKey] = NAMES.map((name) => process.env[name]);
const options = {
  auth: { persistSession: false, autoRefreshToken: false },
  db: { timeout: 10_000 },
};
const server = createClient(url, secretKey, options);
const stranger = createClient(url, publishableKey, options);

// 42501 is Postgres for "permission denied". Any other failure is not proof of a refusal.
const PERMISSION_DENIED = "42501";
let failures = 0;

for (const [table, key] of TABLES) {
  const serverRead = await server.from(table).select(key).limit(1);
  const strangerRead = await stranger.from(table).select(key).limit(1);
  const strangerWrite = await stranger.from(table).insert({});

  const problems = [];
  if (serverRead.error) problems.push(`server cannot read it (${serverRead.error.code})`);
  if (strangerRead.error?.code !== PERMISSION_DENIED) {
    problems.push(`public read was not refused (${strangerRead.error?.code ?? "no error"})`);
  }
  if (strangerWrite.error?.code !== PERMISSION_DENIED) {
    problems.push(`public write was not refused (${strangerWrite.error?.code ?? "no error"})`);
  }

  if (problems.length > 0) failures += 1;
  console.log(`${problems.length === 0 ? "ok  " : "FAIL"} ${table} ${problems.join("; ")}`);
}

console.log(failures === 0 ? "Every table is closed to the public." : `${failures} table(s) failed.`);
process.exit(failures === 0 ? 0 : 1);
