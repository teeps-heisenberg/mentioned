import type { PGlite } from "@electric-sql/pglite";
import { beforeEach, describe, expect, it } from "vitest";
import { getCosts } from "./costs";
import type { CallFunction } from "./database";
import { createLocalDatabase } from "./local-database";
import { applyChange } from "./purchase-store";

let db: PGlite;
let call: CallFunction;

type Answer = { model?: string; cost: number; searches?: number; status?: "ok" | "error" };

/** A report with one question, so a run can have one answer from each assistant. */
async function addAudit(domain: string) {
  const { rows } = await db.query<{ id: string }>(
    `with audit as (
       insert into public.audits (public_id, device_hash, ip_hash, domain, url, status)
       values ($1, 'device', 'ip', $2, 'https://' || $2, 'done') returning id
     ), question as (
       insert into public.questions (audit_id, position, text, kind, tier)
       select id, 1, 'Which one?', 'best_for', 'free' from audit
     )
     select id from audit`,
    [domain.padEnd(16, "x").replaceAll(".", "-"), domain],
  );
  return rows[0]?.id ?? "";
}

async function addRun(
  auditId: string,
  trigger: string,
  { own = 0, answers = [], status = "done", daysAgo = 0 }: {
    own?: number;
    answers?: Answer[];
    status?: string;
    daysAgo?: number;
  },
) {
  const { rows } = await db.query<{ id: string }>(
    `insert into public.runs (audit_id, trigger, status, cost_usd, started_at, finished_at)
     values ($1, $2, $3, $4, now() - make_interval(days => $5), now()) returning id`,
    [auditId, trigger, status, own, daysAgo],
  );
  for (const { model = "chatgpt", cost, searches = 0, status: result = "ok" } of answers) {
    await db.query(
      `insert into public.answers
         (run_id, question_id, model, model_id, status, answer_text, mentioned, searches, cost_usd,
          created_at)
       select $1, id, $3, 'fake', $4, 'Text', false, $5, $6, now() - make_interval(days => $7)
       from public.questions where audit_id = $2`,
      [rows[0]?.id, auditId, model, result, searches, cost, daysAgo],
    );
  }
}

async function buy(auditId: string, product: "report" | "tracker") {
  await applyChange(call, {
    kind: "purchase",
    eventId: crypto.randomUUID(),
    eventType: "test",
    auditId,
    product,
    deviceHash: "buyer",
    email: null,
    sessionId: crypto.randomUUID(),
    customerId: null,
    subscriptionId: product === "tracker" ? crypto.randomUUID() : null,
    status: product === "tracker" ? "active" : "paid",
    periodEnd: null,
    visitId: null,
  });
}

beforeEach(async () => {
  ({ db, call } = await createLocalDatabase());
}, 30_000);

describe("getCosts", () => {
  it("is empty and not broken before the first report", async () => {
    expect(await getCosts(call)).toEqual({
      today: 0,
      spent: 0,
      sold: { report: 0, tracker: 0 },
      trackers: 0,
      runs: [],
      models: [],
      reports: [],
    });
  });

  it("adds what a run cost itself to what its answers cost", async () => {
    const auditId = await addAudit("one.test");
    await addRun(auditId, "free", { own: 0.1, answers: [{ cost: 0.2 }] });
    await addRun(auditId, "free", { own: 0.1, answers: [{ cost: 0.4 }] });
    const { runs, spent, today } = await getCosts(call);
    expect(runs).toEqual([
      { kind: "free", finished: 2, failed: 0, average: 0.4, highest: 0.5, total: 0.8 },
    ]);
    expect(spent).toBeCloseTo(0.8);
    expect(today).toBeCloseTo(0.8);
  });

  it("counts a failed run in what was spent but not in the average", async () => {
    const auditId = await addAudit("one.test");
    await addRun(auditId, "free", { own: 0.2 });
    await addRun(auditId, "free", { own: 0.05, status: "failed" });
    const { runs } = await getCosts(call);
    expect(runs).toEqual([
      { kind: "free", finished: 1, failed: 1, average: 0.2, highest: 0.2, total: 0.25 },
    ]);
  });

  it("puts weekly checks and checks by hand together, because they do the same work", async () => {
    const auditId = await addAudit("one.test");
    await addRun(auditId, "weekly", { own: 1 });
    await addRun(auditId, "manual", { own: 2 });
    const { runs } = await getCosts(call);
    expect(runs).toMatchObject([{ kind: "check", finished: 2, average: 1.5 }]);
  });

  it("leaves answers that were kept from the free check out of an assistant's average", async () => {
    const auditId = await addAudit("one.test");
    await addRun(auditId, "free", { answers: [{ cost: 0.3, searches: 2 }] });
    await addRun(auditId, "full", {
      answers: [{ cost: 0 }, { model: "gemini", cost: 0.01 }, { model: "claude", cost: 0, status: "error" }],
    });
    const { models } = await getCosts(call);
    expect(models).toEqual([
      { model: "chatgpt", asked: 1, failed: 0, searches: 2, average: 0.3, total: 0.3 },
      { model: "claude", asked: 1, failed: 1, searches: 0, average: 0, total: 0 },
      { model: "gemini", asked: 1, failed: 0, searches: 0, average: 0.01, total: 0.01 },
    ]);
  });

  it("looks back thirty days", async () => {
    const auditId = await addAudit("one.test");
    await addRun(auditId, "free", { own: 5, answers: [{ cost: 5 }], daysAgo: 31 });
    await addRun(auditId, "full", { own: 1, daysAgo: 2 });
    const { runs, spent, today, models } = await getCosts(call);
    expect(runs.map((run) => run.kind)).toEqual(["full"]);
    expect(models).toEqual([]);
    expect(spent).toBe(1);
    expect(today).toBe(0);
  });

  it("lists each report with its whole cost and what was bought", async () => {
    const first = await addAudit("first.test");
    const second = await addAudit("second.test");
    await addRun(first, "free", { own: 0.2, daysAgo: 40 });
    await addRun(second, "free", { own: 0.1, daysAgo: 1 });
    await buy(first, "report");
    await buy(first, "tracker");
    await db.query("update public.runs set cost_usd = 2, status = 'done' where trigger = 'full'");
    const { reports, sold, trackers } = await getCosts(call);
    expect(reports).toMatchObject([
      { name: "first.test", free: 0.2, paid: 2, bought: ["report", "tracker"] },
      { name: "second.test", free: 0.1, paid: 0, bought: [] },
    ]);
    expect(sold).toEqual({ report: 1, tracker: 1 });
    expect(trackers).toBe(1);
  });
});
