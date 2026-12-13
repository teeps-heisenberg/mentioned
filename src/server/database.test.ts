import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";

/**
 * Runs the real migration files on a real Postgres (PGlite, in this process), with the roles
 * Supabase provides. It proves the rules in the SQL itself, without needing a hosted project.
 */
const MIGRATIONS = join(process.cwd(), "supabase", "migrations");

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
  -- What older Supabase projects do. The migration must be safe even so.
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
`;

const TABLES = [
  "answers",
  "audits",
  "fix_lists",
  "purchases",
  "questions",
  "rate_limits",
  "runs",
  "scores",
  "stripe_events",
];

const USER_A = "00000000-0000-4000-8000-00000000000a";
const USER_B = "00000000-0000-4000-8000-00000000000b";

let db: PGlite;
let auditId: string;

async function as<T>(role: string, run: () => Promise<T>, userId = ""): Promise<T> {
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [userId]);
  await db.exec(`set role ${role}`);
  try {
    return await run();
  } finally {
    await db.exec("reset role");
  }
}

async function count(table: string): Promise<number> {
  const result = await db.query<{ n: number }>(`select count(*)::int as n from public.${table}`);
  return result.rows[0]?.n ?? -1;
}

function recordPurchase(eventId: string, overrides: Record<string, unknown> = {}) {
  const args = {
    event_id: eventId,
    event_type: "checkout.session.completed",
    audit_id: auditId,
    product: "report",
    device_hash: "device-a",
    email: "buyer@example.com",
    session_id: "cs_1",
    customer_id: "cus_1",
    subscription_id: null,
    status: "paid",
    period_end: null,
    ...overrides,
  };
  return db.query<{ result: string }>(
    "select public.record_purchase($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) as result",
    Object.values(args),
  );
}

beforeAll(async () => {
  db = new PGlite();
  await db.exec(SUPABASE_BASICS);
  for (const file of readdirSync(MIGRATIONS).sort()) {
    await db.exec(readFileSync(join(MIGRATIONS, file), "utf8"));
  }

  await db.query("insert into auth.users (id) values ($1), ($2)", [USER_A, USER_B]);
  const audit = await db.query<{ id: string }>(
    `insert into public.audits (public_id, device_hash, ip_hash, domain, owner_id)
     values ('abcdefghijklmnop', 'device-a', 'ip-a', 'example.com', $1) returning id`,
    [USER_A],
  );
  auditId = audit.rows[0]?.id ?? "";
  const run = await db.query<{ id: string }>(
    "insert into public.runs (audit_id, trigger) values ($1, 'free') returning id",
    [auditId],
  );
  const question = await db.query<{ id: string }>(
    `insert into public.questions (audit_id, position, text, kind, tier)
     values ($1, 1, 'What is best?', 'best_for', 'free') returning id`,
    [auditId],
  );
  const runId = run.rows[0]?.id;
  await db.query(
    `insert into public.answers (run_id, question_id, model, model_id, cache_key)
     values ($1, $2, 'chatgpt', 'test-model', 'key')`,
    [runId, question.rows[0]?.id],
  );
  await db.query(
    "insert into public.scores (run_id, mentioned_count, answered_count) values ($1, 0, 1)",
    [runId],
  );
  await db.query("insert into public.fix_lists (run_id, items) values ($1, '[]')", [runId]);
  await db.query("select public.hit_rate_limit('seed', 3)");
  await recordPurchase("evt_seed", { session_id: "cs_seed" });
}, 30_000);

describe("who can read and write", () => {
  it("has exactly the tables in the plan, every one with row level security on", async () => {
    const result = await db.query<{ relname: string; relrowsecurity: boolean }>(
      `select relname, relrowsecurity from pg_class
       where relnamespace = 'public'::regnamespace and relkind = 'r' order by relname`,
    );
    expect(result.rows).toEqual(TABLES.map((relname) => ({ relname, relrowsecurity: true })));
  });

  it.each(TABLES)("holds a row in %s, so an empty read below means something", async (table) => {
    expect(await count(table)).toBeGreaterThan(0);
  });

  it.each(TABLES)("refuses the publishable key on %s", async (table) => {
    await expect(as("anon", () => count(table))).rejects.toThrow(/permission denied/);
    await expect(
      as("anon", () => db.exec(`insert into public.${table} default values`)),
    ).rejects.toThrow(/permission denied/);
  });

  it("lets a signed-in user see their own audit and not someone else's", async () => {
    expect(await as("authenticated", () => count("audits"), USER_A)).toBe(1);
    expect(await as("authenticated", () => count("audits"), USER_B)).toBe(0);
  });

  it("never lets a signed-in user write, or read the answers directly", async () => {
    await expect(
      as("authenticated", () => db.exec("update public.audits set domain = 'x.com'"), USER_A),
    ).rejects.toThrow(/permission denied/);
    await expect(as("authenticated", () => count("answers"), USER_A)).rejects.toThrow(
      /permission denied/,
    );
  });

  it("lets only the server call the functions", async () => {
    const hit = () => db.query("select public.hit_rate_limit('x', 3)");
    await expect(as("anon", hit)).rejects.toThrow(/permission denied/);
    await expect(as("authenticated", hit, USER_A)).rejects.toThrow(/permission denied/);
    await expect(as("service_role", hit)).resolves.toBeDefined();
  });

  it("lets the server read every table", async () => {
    for (const table of TABLES) {
      expect(await as("service_role", () => count(table))).toBeGreaterThan(0);
    }
  });
});

describe("hit_rate_limit", () => {
  it("allows the first three hits in a day and refuses the fourth", async () => {
    const results: (boolean | undefined)[] = [];
    for (let hit = 0; hit < 4; hit++) {
      const result = await db.query<{ ok: boolean }>("select public.hit_rate_limit('ip', 3) as ok");
      results.push(result.rows[0]?.ok);
    }
    expect(results).toEqual([true, true, true, false]);
  });

  it("starts again on a new day", async () => {
    await db.exec("update public.rate_limits set window_start = window_start - 1 where key = 'ip'");
    const result = await db.query<{ ok: boolean }>("select public.hit_rate_limit('ip', 3) as ok");
    expect(result.rows[0]?.ok).toBe(true);
  });
});

describe("purchases", () => {
  it("records a purchase once when the same event arrives twice", async () => {
    const before = await count("purchases");
    expect((await recordPurchase("evt_1")).rows[0]?.result).toBe("applied");
    expect((await recordPurchase("evt_1")).rows[0]?.result).toBe("duplicate");
    expect(await count("purchases")).toBe(before + 1);
  });

  it("keeps one purchase when a second event names the same checkout session", async () => {
    const before = await count("purchases");
    await recordPurchase("evt_2", { event_type: "checkout.session.async_payment_succeeded" });
    expect(await count("purchases")).toBe(before);
  });

  it("forgets the event if the purchase cannot be saved, so a retry can succeed", async () => {
    await expect(recordPurchase("evt_bad", { product: "yacht" })).rejects.toThrow();
    const event = await db.query("select 1 from public.stripe_events where event_id = 'evt_bad'");
    expect(event.rows).toHaveLength(0);
  });

  it("moves a subscription to canceled", async () => {
    await recordPurchase("evt_3", {
      product: "tracker",
      session_id: "cs_2",
      subscription_id: "sub_1",
      status: "active",
    });
    const result = await db.query<{ result: string }>(
      "select public.update_subscription('evt_4', 'customer.subscription.deleted', 'sub_1', 'canceled', null) as result",
    );
    expect(result.rows[0]?.result).toBe("applied");
    const purchase = await db.query<{ status: string }>(
      "select status from public.purchases where stripe_subscription_id = 'sub_1'",
    );
    expect(purchase.rows[0]?.status).toBe("canceled");
  });

  it("says so when a subscription is not one of ours", async () => {
    const result = await db.query<{ result: string }>(
      "select public.update_subscription('evt_5', 'invoice.paid', 'sub_unknown', 'active', null) as result",
    );
    expect(result.rows[0]?.result).toBe("unknown_subscription");
  });

  it("does not let an audit with a purchase be deleted", async () => {
    await expect(db.query("delete from public.audits where id = $1", [auditId])).rejects.toThrow(
      /foreign key/,
    );
  });
});
