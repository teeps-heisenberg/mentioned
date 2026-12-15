import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Order } from "@/server/payments/types";
import { createLocalDatabase } from "@/server/local-database";
import { hashDevice } from "@/server/visitor";
import { POST } from "./route";

const PUBLIC_ID = "abcdefghijklmnop";
const SECRET = "a".repeat(32);
const TOKEN = "t".repeat(43);
const { services } = vi.hoisted(() => ({ services: { current: {} as Record<string, unknown> } }));
vi.mock("@/server/services", () => ({ appServices: async () => services.current }));

let local: Awaited<ReturnType<typeof createLocalDatabase>>;
let orders: Order[];

beforeEach(async () => {
  vi.spyOn(console, "warn").mockImplementation(() => {});
  orders = [];
  local = await createLocalDatabase();
  await local.call("create_audit", {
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
  await local.db.query("update public.audits set status = 'done'");
  services.current = {
    call: local.call,
    hashSecret: SECRET,
    dailyBudget: 10,
    payments: {
      startCheckout: async (order: Order) => {
        orders.push(order);
        return "https://checkout.stripe.com/c/pay/cs_1";
      },
    },
  };
});

const send = (body: unknown, cookie = `device=${TOKEN}`) =>
  POST(
    new Request("https://mentioned.test/api/stripe/checkout", {
      method: "POST",
      headers: { "content-type": "application/json", origin: "https://mentioned.test", cookie },
      body: JSON.stringify(body),
    }),
    { params: Promise.resolve({}) },
  );

const order = { publicId: PUBLIC_ID, product: "report", visitId: null };

describe("POST /api/stripe/checkout", () => {
  it("sends the buyer to the payment page, for this device", async () => {
    const response = await send(order);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ url: "https://checkout.stripe.com/c/pay/cs_1" });
    expect(orders[0]).toMatchObject({ product: "report", deviceHash: hashDevice(TOKEN, SECRET) });
    expect(response.headers.get("set-cookie")).toBeNull();
  });

  it("ignores a price or an amount sent by the browser", async () => {
    await send({ ...order, price: "price_cheap", amount: 1, auditId: "other" });
    expect(Object.keys(orders[0]!).sort()).toEqual(
      ["auditId", "deviceHash", "product", "publicId", "visitId"],
    );
    expect(orders[0]?.auditId).not.toBe("other");
  });

  it("gives someone who came by a shared link a device of their own first", async () => {
    const response = await send(order, "");
    const token = /^device=([\w-]{43});/.exec(response.headers.get("set-cookie") ?? "")?.[1];
    expect(orders[0]?.deviceHash).toBe(hashDevice(token, SECRET));
  });

  it("refuses an unknown product and an unknown report", async () => {
    expect((await send({ ...order, product: "everything" })).status).toBe(400);
    expect((await send({ ...order, publicId: "zzzzzzzzzzzzzzzz" })).status).toBe(404);
    expect(orders).toEqual([]);
  });

  it("still sells when free checks have used up the day, and stops at twice that", async () => {
    await local.db.query("update public.runs set cost_usd = 10");
    expect((await send(order)).status).toBe(200);
    orders = [];
    await local.db.query("update public.runs set cost_usd = 20");
    const response = await send(order);
    expect(response.status).toBe(503);
    expect((await response.json()).error.code).toBe("budget_reached");
    expect(orders).toEqual([]);
  });

  it("opens at most twenty payment pages a day for one network", async () => {
    for (let n = 0; n < 20; n += 1) expect((await send(order)).status).toBe(200);
    expect((await send(order)).status).toBe(429);
  });

  it("does not sell a report that is not finished, or sell it twice", async () => {
    await local.db.query("update public.audits set status = 'running'");
    expect((await send(order)).status).toBe(409);
    await local.db.query("update public.audits set status = 'done'");
    const audit = await local.db.query<{ id: string }>("select id from public.audits");
    await local.db.query(
      "insert into public.purchases (audit_id, product, device_hash, stripe_checkout_session_id, status) values ($1, 'report', $2, 'cs_0', 'paid')",
      [audit.rows[0]!.id, hashDevice(TOKEN, SECRET)],
    );
    expect((await send(order)).status).toBe(409);
    expect(orders).toEqual([]);
  });
});
