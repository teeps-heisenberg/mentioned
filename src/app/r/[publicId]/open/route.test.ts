import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET as readEntitlement } from "@/app/api/audits/[publicId]/entitlement/route";
import type { CallFunction } from "@/server/database";
import { createLocalDatabase } from "@/server/local-database";
import { applyChange } from "@/server/purchase-store";
import { accessSchema } from "@/lib/report-view";
import { hashDevice } from "@/server/visitor";
import { GET } from "./route";

const SECRET = "a-test-secret-that-is-long-enough-to-use";
const PUBLIC_ID = "abcdefghijklmnop";
const TOKEN = "b".repeat(43);
const BUYER = `device=${TOKEN}`;
const { services } = vi.hoisted(() => ({ services: { current: {} as Record<string, unknown> } }));
vi.mock("@/server/services", () => ({ appServices: async () => services.current }));

let call: CallFunction;
let params: { params: Promise<{ publicId: string }> };

beforeEach(async () => {
  vi.spyOn(console, "log").mockImplementation(() => {});
  params = { params: Promise.resolve({ publicId: PUBLIC_ID }) };
  const local = await createLocalDatabase();
  call = local.call;
  services.current = { call, hashSecret: SECRET };
  await call("create_audit", {
    p_public_id: PUBLIC_ID,
    p_device_hash: "owner",
    p_ip_hash: "ip",
    p_domain: "tidemark.test",
    p_url: "https://tidemark.test/",
    p_name: null,
    p_description: null,
    p_per_day: 3,
    p_daily_budget: 10,
  });
  const found = await local.db.query<{ id: string }>("select id from public.audits");
  await applyChange(call, {
    kind: "purchase",
    eventId: "evt_1",
    eventType: "test",
    auditId: found.rows[0]?.id ?? "",
    product: "report",
    deviceHash: hashDevice(TOKEN, SECRET) ?? "",
    email: null,
    sessionId: "cs_1",
    customerId: null,
    subscriptionId: null,
    status: "paid",
    periodEnd: null,
    visitId: null,
  });
});

async function accessWith(cookie: string) {
  const request = new Request("https://mentioned.test/", { headers: { cookie } });
  return accessSchema.parse(await (await readEntitlement(request, params)).json());
}
const open = (key: string) =>
  GET(new Request(`https://mentioned.test/r/${PUBLIC_ID}/open?key=${key}`), params);

describe("GET /r/[publicId]/open", () => {
  it("opens the paid report on a second device and leaves the key out of the address", async () => {
    const { key } = await accessWith(BUYER);
    const response = await open(key ?? "");
    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe(`/r/${PUBLIC_ID}`);
    const cookie = response.headers.get("set-cookie") ?? "";
    expect(cookie).toContain("HttpOnly");
    expect(await accessWith(cookie.split(";")[0] ?? "")).toEqual({
      report: true,
      tracker: false,
      subscription: null,
      ending: null,
      key,
    });
  });

  it("shows the free report for a key we did not make", async () => {
    const response = await open("00000000-0000-4000-8000-000000000001.forged");
    expect(response.status).toBe(303);
    expect(response.headers.get("set-cookie")).toBeNull();
  });

  it("gives no key to someone who has not paid", async () => {
    const nobody = { report: false, tracker: false, subscription: null, ending: null, key: null };
    expect(await accessWith(`device=${"s".repeat(43)}`)).toEqual(nobody);
    expect(await accessWith("")).toEqual(nobody);
  });
});
