import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { ModelName } from "@/lib/score";
import { runAudit, type Services } from "./audit-runner";
import type { CallFunction } from "./database";
import { createLocalDatabase } from "./local-database";
import { fakeProvider, fakeReader } from "./providers/fake";
import { ProviderError } from "./providers/types";
import { applyChange } from "./purchase-store";
import { checkNow, createAudit, getReport, resumeRun, startDueChecks } from "./report-store";
import { viewReport } from "./report-view";

const ALL: ModelName[] = ["chatgpt", "claude", "gemini"];
const DAY = 86_400_000;
let db: PGlite;
let call: CallFunction;
let publicId: string;
let count = 0;
let fails: (name: ModelName) => boolean;
let mentioned: boolean;
let asked: string[];
let services: Services;

async function report(full = true) {
  const found = await getReport(call, publicId, full);
  if (!found) throw new Error("No report");
  return found;
}

async function buy(product: "report" | "tracker") {
  const subscriptionId = product === "tracker" ? crypto.randomUUID() : null;
  await applyChange(call, {
    kind: "purchase",
    eventId: crypto.randomUUID(),
    eventType: "test",
    auditId: (await report()).id,
    product,
    deviceHash: "buyer",
    email: null,
    sessionId: crypto.randomUUID(),
    customerId: "cus_1",
    subscriptionId,
    status: product === "tracker" ? "active" : "paid",
    periodEnd: null,
    visitId: null,
  });
  return subscriptionId ?? "";
}

const change = (subscriptionId: string, status: "active" | "past_due" | "canceled") =>
  applyChange(call, {
    kind: "subscription",
    eventId: crypto.randomUUID(),
    eventType: "test",
    subscriptionId,
    status,
    periodEnd: null,
    endsAt: null,
  });

const run = () => runAudit(publicId, services);

/** Moves everything that happened to this report into the past. */
async function daysPass(days: number) {
  const { id } = await report();
  await db.query(
    `update public.runs set started_at = started_at - make_interval(days => $2),
       finished_at = finished_at - make_interval(days => $2) where audit_id = $1`,
    [id, days],
  );
  await db.query(
    "update public.audits set next_run_at = next_run_at - make_interval(days => $2) where id = $1",
    [id, days],
  );
}

async function tracked() {
  await run();
  const subscriptionId = await buy("tracker");
  await run();
  return subscriptionId;
}

beforeAll(async () => {
  ({ db, call } = await createLocalDatabase());
}, 30_000);

beforeEach(async () => {
  for (const level of ["log", "warn", "error"] as const) {
    vi.spyOn(console, level).mockImplementation(() => {});
  }
  // Reports of earlier tests are not waiting for anything.
  await db.exec("update public.audits set next_run_at = null, status = 'done'");
  count += 1;
  fails = () => false;
  mentioned = false;
  asked = [];
  services = {
    call,
    reader: fakeReader(({ name, data }) => {
      if (name === "business") {
        return {
          about_a_business: true,
          name: "Acme Tools",
          what: "a booking tool",
          who: "small hotels",
          category: "hotel booking software",
          location: "",
        };
      }
      if (name === "questions") {
        const kind = data.includes("hotel 1?") ? "hostel" : "hotel";
        return {
          questions: Array.from({ length: 20 }, (_, i) => ({
            text: `What is the best booking tool for ${kind} ${i + 1}?`,
            kind: "best_for",
          })),
        };
      }
      if (name === "fixes") {
        return {
          fixes: ["Q1", "Q2", "Q3"].map((id, i) => ({
            title: `Write about the ${["first", "second", "third"][i]} need`,
            how: "Write one page that answers this question in its first paragraph, in plain words.",
            because: [id],
          })),
        };
      }
      return { businesses: ["Bolt"] };
    }),
    providers: (full) =>
      (full ? ALL : ALL.slice(0, 1)).map((name) =>
        fakeProvider(name, async (question) => {
          asked.push(`${name} ${question}`);
          if (fails(name)) throw new ProviderError("timeout");
          return { text: mentioned ? "Try Bolt or Acme Tools." : "Try Bolt." };
        }),
      ),
    fetchText: async () => "Acme Tools. Bookings made simple for small hotels.",
  };
  const created = await createAudit(call, {
    publicId: `tracked${count}`.padEnd(16, "x"),
    deviceHash: "device",
    ipHash: `ip${count}`,
    domain: `acme${count}.com`,
    url: `https://acme${count}.com/`,
    name: null,
    description: null,
    perDay: 3,
    dailyBudget: 1_000,
  });
  if (!("publicId" in created)) throw new Error("Not created");
  publicId = created.publicId;
});

describe("the weekly check", () => {
  it("plans the first one seven days after the report", async () => {
    await tracked();
    const { nextCheckAt, run: full } = await report();
    const midnight = new Date(full.startedAt).setUTCHours(0, 0, 0, 0);
    expect(new Date(nextCheckAt ?? 0).getTime()).toBe(midnight + 7 * DAY);
    expect(await startDueChecks(call, 2)).toEqual([]);
  });

  it("asks the same 20 questions again and keeps both results", async () => {
    await tracked();
    const before = await report();
    await daysPass(7);
    mentioned = true;
    asked = [];
    expect(await startDueChecks(call, 2)).toEqual([publicId]);
    await run();

    const after = await report();
    expect(after).toMatchObject({ status: "done", run: { trigger: "weekly" } });
    expect(asked).toHaveLength(60);
    expect(after.questions.map(({ text }) => text)).toEqual(
      before.questions.map(({ text }) => text),
    );
    expect(after.checks).toMatchObject([
      { mentionedCount: 0, answeredCount: 60 },
      { mentionedCount: 60, answeredCount: 60 },
    ]);
    expect(new Date(after.nextCheckAt ?? 0).getTime()).toBeGreaterThan(Date.now() + 6 * DAY - 1);
  });

  it("starts once when the daily call arrives twice", async () => {
    await tracked();
    await daysPass(7);
    await Promise.all([startDueChecks(call, 2), startDueChecks(call, 2)]);
    expect((await report()).runCount).toBe(3);
  });

  it.each(["past_due", "canceled"] as const)("does not run for a %s tracker", async (status) => {
    const subscriptionId = await tracked();
    await daysPass(7);
    await change(subscriptionId, status);
    expect(await startDueChecks(call, 2)).toEqual([]);
    await change(subscriptionId, "active");
    expect(await startDueChecks(call, 2)).toEqual([publicId]);
  });

  it("does not run for a report that was bought once", async () => {
    await run();
    await buy("report");
    await run();
    await daysPass(30);
    expect(await startDueChecks(call, 2)).toEqual([]);
    expect((await report()).nextCheckAt).toBeNull();
  });

  it("keeps the earlier report when a check fails, and tries again the next day", async () => {
    await tracked();
    const before = await report();
    await daysPass(7);
    await startDueChecks(call, 2);
    fails = () => true;
    await run();

    const after = await report();
    expect(after).toMatchObject({ status: "done", errorCode: null, run: { id: before.run.id } });
    expect(after.score).toEqual(before.score);
    expect(after.checks).toHaveLength(1);
    expect(after.failedCheckAt).not.toBeNull();

    fails = () => false;
    expect(await startDueChecks(call, 2)).toEqual([publicId]);
    await run();
    expect(await report()).toMatchObject({ failedCheckAt: null, run: { trigger: "weekly" } });
  });

  it("goes on with a paid report that nobody finished", async () => {
    await run();
    await buy("report");
    await runAudit(publicId, services, { stopAfterMs: 0 });
    expect((await report()).status).toBe("running");
    expect(await startDueChecks(call, 2)).toEqual([publicId]);
    await run();
    expect((await report()).status).toBe("done");
  });

  it("takes no more than it was asked to", async () => {
    await tracked();
    await daysPass(7);
    expect(await startDueChecks(call, 0)).toEqual([]);
  });

  it("asks again only what failed in a weekly check", async () => {
    await tracked();
    await daysPass(7);
    await startDueChecks(call, 2);
    fails = (name) => name === "claude";
    await run();
    expect((await report()).score?.answeredCount).toBe(40);
    fails = () => false;
    asked = [];
    expect(await resumeRun(call, publicId, 5)).toBe("resumed");
    await run();
    expect(asked).toHaveLength(20);
    expect((await report()).score?.answeredCount).toBe(60);
  });
});

describe("check again now", () => {
  it("works once a day, for a tracker only", async () => {
    await run();
    await buy("report");
    await run();
    expect(await checkNow(call, publicId)).toBe("not_allowed");
    await buy("tracker");
    expect((await report()).checkedToday).toBe(false);
    expect(await checkNow(call, publicId)).toBe("started");
    expect(await checkNow(call, publicId)).toBe("not_allowed");
    await run();
    expect(await report()).toMatchObject({ checkedToday: true, run: { trigger: "manual" } });
    expect(await checkNow(call, publicId)).toBe("rate_limited");
    await daysPass(1);
    expect(await checkNow(call, publicId)).toBe("started");
    expect(await checkNow(call, "nope")).toBe("not_found");
  });

  it("does not use up the day when it fails, but does not go on for ever", async () => {
    await tracked();
    fails = () => true;
    const results = [];
    for (let i = 0; i < 4; i++) {
      results.push(await checkNow(call, publicId));
      await run();
    }
    expect(results).toEqual(["started", "started", "started", "rate_limited"]);
  });
});

describe("who sees the trend", () => {
  it("is sent to the tracker, and not to a report buyer or a stranger", async () => {
    await tracked();
    const full = await report();
    const viewer = { deviceHash: "buyer", paid: true };
    expect(viewReport(full, { ...viewer, tracker: true }).tracker?.checks).toHaveLength(1);
    expect(viewReport(full, { ...viewer, tracker: false }).tracker).toBeNull();

    expect(await report(false)).toMatchObject({
      checks: [],
      nextCheckAt: null,
      run: { trigger: "free" },
    });
    await checkNow(call, publicId);
    expect((await report(false)).status).toBe("done");
  });
});
