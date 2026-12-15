import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { ModelName } from "@/lib/score";
import { runAudit, type Services } from "./audit-runner";
import { DatabaseError, type CallFunction } from "./database";
import { createLocalDatabase } from "./local-database";
import { fakeProvider, fakeReader } from "./providers/fake";
import { ProviderError } from "./providers/types";
import { applyChange } from "./purchase-store";
import { createAudit, createLease, getReport, restartAudit, resumeRun } from "./report-store";

let db: PGlite;
let call: CallFunction;
let publicId: string;
let next = 0;

const profile = {
  about_a_business: true,
  name: "Acme Tools",
  what: "a booking tool",
  who: "small hotels",
  category: "hotel booking software",
  location: "",
};
const questions = Array.from({ length: 8 }, (_, i) => ({
  text: `What is the best booking tool for hotel ${i + 1}?`,
  kind: "best_for",
}));
const moreQuestions = Array.from({ length: 20 }, (_, i) => ({
  text: `Which booking tool suits hostel ${i + 1}?`,
  kind: "best_for",
}));
const fixes = ["Q1", "Q2", "Q3"].map((id, i) => ({
  title: `Write about the ${["first", "second", "third"][i]} need`,
  how: "Write one page that answers this question in its first paragraph, in plain words.",
  because: [id],
}));
const ALL: ModelName[] = ["chatgpt", "claude", "gemini"];
const reader = () =>
  fakeReader(({ name, data }) => {
    if (name === "business") return profile;
    if (name === "questions") {
      return { questions: data.includes("hotel 1?") ? moreQuestions : questions };
    }
    if (name === "fixes") return { fixes };
    return { businesses: ["Bolt"] };
  });

const reply = { text: "Try Bolt or Acme Tools.", costUsd: 0.01 };

function services(overrides: Partial<Services> = {}): Services {
  return {
    call,
    reader: reader(),
    providers: (full) =>
      (full ? ALL : ALL.slice(0, 1)).map((name) => fakeProvider(name, async () => reply)),
    fetchText: async () => "Acme Tools. Bookings made simple for small hotels.",
    ...overrides,
  };
}

const create = (overrides: Partial<Parameters<typeof createAudit>[1]> = {}) => {
  next += 1;
  return createAudit(call, {
    publicId: `report${next}`.padEnd(16, "x"),
    deviceHash: "device",
    ipHash: `ip${next}`,
    domain: `acme${next}.com`,
    url: `https://acme${next}.com/`,
    name: null,
    description: null,
    perDay: 3,
    dailyBudget: 1_000,
    ...overrides,
  });
};

async function report(full = true) {
  const found = await getReport(call, publicId, full);
  if (!found) throw new Error("No report");
  return found;
}
const answers = async () => (await report()).questions.flatMap((question) => question.answers);

beforeAll(async () => {
  ({ db, call } = await createLocalDatabase());
}, 30_000);

beforeEach(async () => {
  vi.spyOn(console, "log").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
  const created = await create();
  if (!("publicId" in created)) throw new Error("Not created");
  publicId = created.publicId;
});

describe("runAudit", () => {
  it("goes from a website to a score", async () => {
    await runAudit(publicId, services());
    const done = await report();
    expect(done.status).toBe("done");
    expect(done.profile?.name).toBe("Acme Tools");
    expect(done.questions).toHaveLength(5);
    expect(done.score).toMatchObject({ mentionedCount: 5, answeredCount: 5 });
    expect((await answers())[0]).toMatchObject({
      status: "ok",
      position: 2,
      competitors: ["Bolt"],
    });
  });

  it("does not fail the report when one answer fails", async () => {
    const provider = fakeProvider("chatgpt", async (question) => {
      if (question.includes("hotel 2")) throw new ProviderError("timeout");
      return reply;
    });
    await runAudit(publicId, services({ providers: () => [provider] }));
    expect((await report()).score).toMatchObject({ mentionedCount: 4, answeredCount: 4 });
    expect((await answers()).map(({ status }) => status)).toEqual([
      "ok",
      "error",
      "ok",
      "ok",
      "ok",
    ]);
  });

  it("counts nothing when every answer fails, and stops asking after three", async () => {
    const ask = vi.fn(async () => {
      throw new ProviderError("timeout", { costUsd: 0.01 });
    });
    await runAudit(publicId, services({ providers: () => [fakeProvider("chatgpt", ask)] }));
    const failed = await report();
    expect(failed).toMatchObject({ status: "failed", errorCode: "provider_failed", score: null });
    // Four are in flight together, so the fifth is the one that is skipped.
    expect(ask).toHaveBeenCalledTimes(4);
  });

  it("asks again at the end when an assistant was only busy for a while", async () => {
    let calls = 0;
    // Busy for both tries of the first four questions, and fine after that.
    const provider = fakeProvider("chatgpt", async () => {
      calls += 1;
      if (calls <= 8) throw new ProviderError("unavailable", { costUsd: 0.01 });
      return reply;
    });
    await runAudit(publicId, services({ providers: () => [provider] }), { pausesMs: [5] });
    expect((await report()).score).toMatchObject({ answeredCount: 5 });
    const { rows } = await db.query<{ cost: string }>(
      "select sum(cost_usd) as cost from public.answers where run_id = $1",
      [(await report()).run.id],
    );
    // Five answers, and the eight tries that cost something and gave nothing.
    expect(Number(rows[0]?.cost)).toBeCloseTo(5 * 0.01 + 8 * 0.01);
  });

  it("gives up on an assistant that stays busy, and keeps what the others said", async () => {
    const ask = vi.fn(async () => {
      throw new ProviderError("unavailable");
    });
    const one = services({
      providers: () => [fakeProvider("chatgpt", async () => reply), fakeProvider("gemini", ask)],
    });
    await runAudit(publicId, one, { pausesMs: [5] });
    expect((await report()).score).toMatchObject({ answeredCount: 5 });
    const gemini = (await answers()).filter(({ model }) => model === "gemini");
    expect(gemini.map(({ status }) => status)).toEqual(Array(5).fill("error"));
    // At most two rounds of five questions, and every call is tried twice.
    expect(ask.mock.calls.length).toBeLessThanOrEqual(20);
    expect((await report()).status).toBe("done");
  });

  it("says why when the site cannot be read", async () => {
    await runAudit(publicId, services({ fetchText: async () => "Loading" }));
    expect(await report()).toMatchObject({ status: "failed", errorCode: "site_unreachable" });
  });

  it("asks each question once when two requests run the same report", async () => {
    const ask = vi.fn(async () => reply);
    const shared = services({ providers: () => [fakeProvider("chatgpt", ask)] });
    await Promise.all([runAudit(publicId, shared), runAudit(publicId, shared)]);
    await runAudit(publicId, shared);
    expect(ask).toHaveBeenCalledTimes(5);
    expect((await report()).status).toBe("done");
  });

  it("stops when time is up, and the next call finishes without repeating work", async () => {
    const asked: string[] = [];
    const provider = fakeProvider("chatgpt", async (question) => {
      asked.push(question);
      return reply;
    });
    const shared = services({ providers: () => [provider] });
    await runAudit(publicId, shared, { stopAfterMs: 0 });
    expect((await report()).status).toBe("running");
    expect(asked).toHaveLength(0);
    await runAudit(publicId, shared);
    expect((await report()).status).toBe("done");
    expect(new Set(asked).size).toBe(5);
    expect(asked).toHaveLength(5);
  });

  it("saves again when the database did not answer, and loses no answer", async () => {
    let misses = 2;
    const ask = vi.fn(async () => reply);
    const flaky: CallFunction = async (name, args) => {
      if (["save_answer", "finish_run"].includes(name) && misses > 0) {
        misses -= 1;
        throw new DatabaseError(name, new Error("no answer"));
      }
      return call(name, args);
    };
    const one = services({ call: flaky, providers: () => [fakeProvider("chatgpt", ask)] });
    await runAudit(publicId, one, { saveAgainMs: [1, 1] });
    expect((await report()).score).toMatchObject({ answeredCount: 5 });
    expect(ask).toHaveBeenCalledTimes(5);
  });

  it("does not save again for ever", async () => {
    const saves = vi.fn();
    const broken: CallFunction = async (name, args) => {
      if (name !== "save_answer") return call(name, args);
      saves();
      throw new DatabaseError(name, new Error("no answer"));
    };
    await runAudit(publicId, services({ call: broken }), { saveAgainMs: [1, 1] });
    expect((await report()).status).toBe("failed");
    // Four at once, three tries each.
    expect(saves.mock.calls.length).toBeLessThanOrEqual(12);
  });

  it("leaves a report alone that was started again just before it took it", async () => {
    const restarting: CallFunction = async (name, args) => {
      if (name === "take_lease") {
        const description = { name: "Acme Rooms", description: "Rooms by the hour" };
        // A failed report can be started again by its owner.
        await db.query("update public.audits set status = 'failed' where public_id = $1", [publicId]);
        const again = { publicId, deviceHash: "device", description, maxRuns: 4, dailyBudget: 1_000 };
        expect(await restartAudit(call, again)).toBe("restarted");
      }
      return call(name, args);
    };
    await runAudit(publicId, services({ call: restarting }));
    expect((await report()).status).toBe("reading");
    await runAudit(publicId, services());
    expect((await report()).status).toBe("done");
  });

  it("cannot write after someone else took the report over", async () => {
    const { id, run } = await report();
    const slow = createLease(call, id, run.id);
    expect(await slow.take()).toBe(true);
    expect(await createLease(call, id, run.id).take()).toBe(false);

    await db.query("update public.audits set lease_until = now() - interval '1s' where id = $1", [
      id,
    ]);
    expect(await createLease(call, id, run.id).take()).toBe(true);
    await expect(slow.fail("internal", 0)).rejects.toThrow("no longer holds");
    expect((await report()).status).toBe("reading");
  });
});

describe("the full report", () => {
  const PER_DAY = 2;

  async function pay(status: "paid" | "canceled" = "paid") {
    const { id } = await report();
    await applyChange(call, {
      kind: "purchase",
      eventId: crypto.randomUUID(),
      eventType: "test",
      auditId: id,
      product: status === "paid" ? "report" : "tracker",
      deviceHash: "buyer",
      email: null,
      sessionId: crypto.randomUUID(),
      customerId: null,
      subscriptionId: status === "paid" ? null : crypto.randomUUID(),
      status,
      periodEnd: null,
      visitId: null,
    });
  }
  /** All three assistants, where one can be made to fail and every question is written down. */
  function watched(fails: (name: ModelName, question: string) => boolean = () => false) {
    const asked: string[] = [];
    const shared = services({
      providers: (full) =>
        (full ? ALL : ALL.slice(0, 1)).map((name) =>
          fakeProvider(name, async (question) => {
            asked.push(`${name} ${question}`);
            if (fails(name, question)) throw new ProviderError("timeout", { costUsd: 0.01 });
            return reply;
          }),
        ),
    });
    return { asked, shared };
  }

  it("asks 20 questions on three assistants and keeps the free answers", async () => {
    const { asked, shared } = watched();
    await runAudit(publicId, shared);
    expect(asked).toHaveLength(5);
    await pay();
    expect(await report()).toMatchObject({ status: "questions", run: { trigger: "full" } });

    await runAudit(publicId, shared);
    const full = await report();
    expect(full.status).toBe("done");
    expect(full.questions.map(({ position }) => position)).toEqual(
      Array.from({ length: 20 }, (_, i) => i + 1),
    );
    expect(full.questions.every(({ answers: given }) => given.length === 3)).toBe(true);
    expect(full.score).toMatchObject({ answeredCount: 60, perModel: { gemini: { answered: 20 } } });
    expect(asked).toHaveLength(60);
    expect(new Set(asked).size).toBe(60);
  });

  it("gives everyone else the free part only", async () => {
    await runAudit(publicId, services());
    const before = await report(false);
    await pay();
    const during = await report(false);
    await runAudit(publicId, services());
    const after = await report(false);
    for (const free of [during, after]) {
      expect(free).toMatchObject({ status: "done", errorCode: null, isBought: true });
      expect(free.questions).toEqual(before.questions);
      expect(free.score).toEqual(before.score);
    }
  });

  it("starts when a purchase arrived before the free part was finished", async () => {
    await pay();
    expect((await report()).run.trigger).toBe("free");
    await runAudit(publicId, services());
    expect(await report()).toMatchObject({ status: "questions", run: { trigger: "full" } });
  });

  it("does not start for a purchase that is not valid, or twice for two purchases", async () => {
    await runAudit(publicId, services());
    await pay("canceled");
    expect((await report()).run.trigger).toBe("free");
    await pay();
    await pay();
    expect((await report()).runCount).toBe(2);
  });

  it("does not let one broken assistant stop the others", async () => {
    const { asked, shared } = watched((name) => name === "claude");
    await runAudit(publicId, shared);
    await pay();
    await runAudit(publicId, shared);
    const done = await report();
    expect(done).toMatchObject({ status: "done", score: { answeredCount: 40 } });
    // Four in flight together, then no more.
    expect(asked.filter((line) => line.startsWith("claude"))).toHaveLength(4);
  });

  it("goes on after a stop without asking anything twice", async () => {
    const { asked, shared } = watched();
    await runAudit(publicId, shared);
    await pay();
    await runAudit(publicId, shared, { stopAfterMs: 0 });
    expect((await report()).status).toBe("running");
    await runAudit(publicId, shared);
    expect((await report()).status).toBe("done");
    expect(new Set(asked).size).toBe(asked.length);
  });

  it("asks again only what failed, a few times a day", async () => {
    let broken = true;
    const { asked, shared } = watched(
      (name, question) => broken && name === "gemini" && question.includes("hotel 2?"),
    );
    await runAudit(publicId, shared);
    expect(await resumeRun(call, publicId, PER_DAY)).toBe("not_allowed");
    await pay();
    await runAudit(publicId, shared);
    expect((await report()).score?.answeredCount).toBe(59);

    expect(await resumeRun(call, publicId, PER_DAY)).toBe("resumed");
    expect((await report()).status).toBe("running");
    await runAudit(publicId, shared);
    broken = false;
    expect(await resumeRun(call, publicId, PER_DAY)).toBe("resumed");
    await runAudit(publicId, shared);
    expect((await report()).score?.answeredCount).toBe(60);
    expect(asked).toHaveLength(62);
    expect(await resumeRun(call, publicId, PER_DAY)).toBe("not_allowed");
    expect(await resumeRun(call, "nope", PER_DAY)).toBe("not_found");
  });

  /** Nobody names the business, so there is something to fix. */
  function ignored(writer: () => unknown) {
    const shared = services({
      reader: fakeReader((request) =>
        request.name === "fixes"
          ? writer()
          : request.name === "businesses"
            ? { businesses: ["Bolt"] }
            : request.name === "business"
              ? profile
              : { questions: request.data.includes("hotel 1?") ? moreQuestions : questions },
      ),
      providers: (full) =>
        (full ? ALL : ALL.slice(0, 1)).map((name) =>
          fakeProvider(name, async () => ({ text: "Try Bolt." })),
        ),
    });
    return shared;
  }

  it("writes what to fix for the buyer, and for nobody else", async () => {
    const shared = ignored(() => ({ fixes }));
    await runAudit(publicId, shared);
    expect((await report()).fixes).toBeNull();
    await pay();
    await runAudit(publicId, shared);
    const full = await report();
    expect(full.fixes).toHaveLength(3);
    expect(full.fixes?.[0]).toMatchObject({ questions: [1], sources: [], answers: 3 });
    expect((await report(false)).fixes).toBeNull();
    expect(await resumeRun(call, publicId, PER_DAY)).toBe("not_allowed");
  });

  it("finishes without the list when it cannot be written, and writes it when asked again", async () => {
    let works = false;
    const shared = ignored(() => ({ fixes: works ? fixes : [] }));
    await runAudit(publicId, shared);
    await pay();
    await runAudit(publicId, shared);
    expect(await report()).toMatchObject({ status: "done", fixes: null });

    works = true;
    expect(await resumeRun(call, publicId, PER_DAY)).toBe("resumed");
    expect((await report()).status).toBe("running");
    await runAudit(publicId, shared);
    expect((await report()).fixes).toHaveLength(3);
  }, 15_000);

  it("stops asking again after the daily limit", async () => {
    const { shared } = watched((name) => name === "claude");
    await runAudit(publicId, shared);
    await pay();
    const results = [];
    for (let i = 0; i < 3; i++) {
      await runAudit(publicId, shared);
      results.push(await resumeRun(call, publicId, PER_DAY));
    }
    expect(results).toEqual(["resumed", "resumed", "rate_limited"]);
  });
});

describe("createAudit", () => {
  it("opens the same report for the same site on the same day, for free", async () => {
    const again = await create({ domain: (await report()).domain, ipHash: "x", perDay: 0 });
    expect(again).toEqual({ result: "reused", publicId });
  });

  it("does not reuse a report that failed", async () => {
    await runAudit(publicId, services({ fetchText: async () => "" }));
    expect((await create({ domain: (await report()).domain })).result).toBe("created");
  });

  it("stops the fourth report from one address in a day", async () => {
    const results = [];
    for (let i = 0; i < 4; i++) results.push((await create({ ipHash: "same" })).result);
    expect(results).toEqual(["created", "created", "created", "rate_limited"]);
  });

  it("stops when the daily budget is spent", async () => {
    await runAudit(publicId, services());
    expect((await create({ dailyBudget: 0.01 })).result).toBe("budget_reached");
  });

  it("counts what a report under way is going to cost", async () => {
    await db.exec("update public.runs set status = 'done', cost_usd = 0; update public.answers set cost_usd = 0");
    const results = [];
    for (let i = 0; i < 6; i++) results.push((await create({ dailyBudget: 0.5 })).result);
    // Each one is expected to cost 15 cents until we know better.
    expect(results.filter((result) => result === "created")).toHaveLength(4);
    expect(results.slice(4)).toEqual(["budget_reached", "budget_reached"]);
    await db.exec("update public.runs set status = 'done'");
    expect((await create({ dailyBudget: 0.5 })).result).toBe("created");
  });
});

describe("restartAudit", () => {
  const description = { name: "Acme Rooms", description: "Rooms for rent by the hour" };
  const restart = (overrides: Partial<Parameters<typeof restartAudit>[1]> = {}) =>
    restartAudit(call, {
      publicId,
      deviceHash: "device",
      description,
      maxRuns: 4,
      dailyBudget: 1_000,
      ...overrides,
    });

  it("runs again with the owner's own description, once", async () => {
    await runAudit(publicId, services());
    expect(await restart()).toBe("restarted");
    expect(await report()).toMatchObject({ status: "reading", profile: null, questions: [] });
    await runAudit(publicId, services());
    expect(await report()).toMatchObject({ status: "done", profile: { name: "Acme Rooms" } });
    expect(await restart()).toBe("not_allowed");
  });

  it("keeps counting what the first try cost", async () => {
    const spent = async () => {
      const result = await db.query<{ total: number }>(
        `select (sum(runs.cost_usd) + coalesce((select sum(answers.cost_usd) from public.answers
           join public.runs on runs.id = answers.run_id
           join public.audits on audits.id = runs.audit_id where public_id = $1), 0))::float as total
         from public.runs join public.audits on audits.id = runs.audit_id where public_id = $1`,
        [publicId],
      );
      return result.rows[0]?.total;
    };
    await runAudit(publicId, services());
    expect(await spent()).toBeCloseTo(0.05);
    await restart();
    expect(await spent()).toBeCloseTo(0.05);
  });

  it("lets a failed report be tried again, up to the limit", async () => {
    const broken = services({ fetchText: async () => "" });
    const results = [];
    for (let i = 0; i < 4; i++) {
      await runAudit(publicId, broken);
      results.push(await restart({ description: null }));
    }
    expect(results).toEqual(["restarted", "restarted", "restarted", "not_allowed"]);
  });

  it("refuses another device, a report that is fine, and an unknown one", async () => {
    await runAudit(publicId, services());
    expect(await restart({ deviceHash: "stranger" })).toBe("not_allowed");
    expect(await restart({ description: null })).toBe("not_allowed");
    expect(await restart({ publicId: "nope" })).toBe("not_found");
  });

  it("shuts out the worker that was still busy with the old version", async () => {
    const { id, run } = await report();
    const old = createLease(call, id, run.id);
    await old.take();
    await restart();
    await expect(old.renew()).rejects.toThrow("no longer holds");
  });
});
