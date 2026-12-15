import type { PGlite } from "@electric-sql/pglite";
import { beforeEach, describe, expect, it } from "vitest";
import { signKey } from "./access";
import type { CallFunction } from "./database";
import { createLocalDatabase } from "./local-database";
import { getOwnReports } from "./own-reports";
import { DEVICE_COOKIE, hashDevice } from "./visitor";

const SECRET = "a".repeat(32);
const TOKEN = "t".repeat(43);
const ME = hashDevice(TOKEN, SECRET) ?? "";
const cookies = (...more: string[]) => [`${DEVICE_COOKIE}=${TOKEN}`, ...more].join("; ");

let db: PGlite;
let call: CallFunction;

async function addReport(publicId: string, device: string, status = "done") {
  const { rows } = await db.query<{ id: string }>(
    `insert into public.audits (public_id, device_hash, ip_hash, domain, status)
     values ($1, $2, 'ip', $3, $4) returning id`,
    [publicId.padEnd(16, "0"), device, `${publicId}.example`, status],
  );
  return rows[0]?.id ?? "";
}

async function addRun(auditId: string, trigger: string, mentioned: number, answered: number) {
  await db.query(
    `with run as (
       insert into public.runs (audit_id, trigger, status, started_at)
       values ($1, $2, 'done', clock_timestamp()) returning id
     )
     insert into public.scores (run_id, mentioned_count, answered_count) select id, $3, $4 from run`,
    [auditId, trigger, mentioned, answered],
  );
}

async function buy(auditId: string, device: string, product = "report", status = "paid") {
  const { rows } = await db.query<{ id: string }>(
    `insert into public.purchases (audit_id, product, device_hash, stripe_checkout_session_id, status)
     values ($1, $2, $3, gen_random_uuid()::text, $4) returning id`,
    [auditId, product, device, status],
  );
  return rows[0]?.id ?? "";
}

beforeEach(async () => {
  ({ db, call } = await createLocalDatabase());
}, 30_000);

describe("the reports of one browser", () => {
  it("is empty without a cookie, and the database is not asked", async () => {
    const refused: CallFunction = async () => Promise.reject(new Error("asked"));
    expect(await getOwnReports(refused, null, SECRET)).toEqual([]);
  });

  it("lists what this browser started, newest first, and nobody else's", async () => {
    await addRun(await addReport("first", ME), "free", 1, 5);
    await addRun(await addReport("second", ME), "free", 0, 5);
    await addReport("theirs", "another device");
    const found = await getOwnReports(call, cookies(), SECRET);
    expect(found.map(({ name, mentioned, answered }) => [name, mentioned, answered])).toEqual([
      ["second.example", 0, 5],
      ["first.example", 1, 5],
    ]);
  });

  it("lists a report bought here that somebody else started, with the paid count", async () => {
    const id = await addReport("bought", "another device");
    await addRun(id, "free", 1, 5);
    await addRun(id, "full", 9, 60);
    await buy(id, ME);
    const [report] = await getOwnReports(call, cookies(), SECRET);
    expect(report).toMatchObject({ mentioned: 9, answered: 60, report: true, tracker: false });
  });

  it("never shows the paid count to the one who started it but did not pay", async () => {
    const id = await addReport("shared", ME);
    await addRun(id, "free", 1, 5);
    await addRun(id, "full", 9, 60);
    await buy(id, "another device");
    const [report] = await getOwnReports(call, cookies(), SECRET);
    expect(report).toMatchObject({ mentioned: 1, answered: 5, report: false });
  });

  it("goes back to the free part when a tracker has ended", async () => {
    const id = await addReport("ended", ME);
    await addRun(id, "free", 1, 5);
    await addRun(id, "full", 9, 60);
    await buy(id, ME, "tracker", "canceled");
    const [report] = await getOwnReports(call, cookies(), SECRET);
    expect(report).toMatchObject({ mentioned: 1, report: false, tracker: false });
  });

  it("lists a report opened with a private link, and ignores a made-up link", async () => {
    const id = await addReport("linked", "another device");
    await addRun(id, "full", 9, 60);
    const purchase = await buy(id, "another device");
    const real = `key_linked0000000000=${signKey(purchase, SECRET)}`;
    const madeUp = `key_linked0000000000=${signKey(purchase, "b".repeat(32))}`;
    expect(await getOwnReports(call, real, SECRET)).toHaveLength(1);
    expect(await getOwnReports(call, madeUp, SECRET)).toEqual([]);
  });

  it("says when one is still being made", async () => {
    await addReport("new", ME, "running");
    const [report] = await getOwnReports(call, cookies(), SECRET);
    expect(report).toMatchObject({ status: "running", mentioned: null, answered: null });
  });
});
