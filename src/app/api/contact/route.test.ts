import { beforeEach, describe, expect, it, vi } from "vitest";
import type { CallFunction } from "@/server/database";
import { createLocalDatabase } from "@/server/local-database";
import { getMessages } from "@/server/messages";
import { POST } from "./route";

const { services } = vi.hoisted(() => ({ services: { current: {} as Record<string, unknown> } }));
vi.mock("@/server/services", () => ({ appServices: async () => services.current }));

let call: CallFunction;
const message = { email: "buyer@example.com", message: "My report stopped half way." };
const send = (body: unknown, { ip = "203.0.113.1", origin = "https://mentioned.test" } = {}) =>
  POST(
    new Request("https://mentioned.test/api/contact", {
      method: "POST",
      headers: { origin, host: "mentioned.test", "x-forwarded-for": ip },
      body: JSON.stringify(body),
    }),
    { params: Promise.resolve({}) },
  );

beforeEach(async () => {
  for (const level of ["log", "warn"] as const) vi.spyOn(console, level).mockImplementation(() => {});
  ({ call } = await createLocalDatabase());
  services.current = { call, hashSecret: "a".repeat(32) };
}, 30_000);

describe("writing to us", () => {
  it("keeps the message where the owner can read it", async () => {
    const response = await send({ ...message, report: "YgsTds6M5EYnXXmb" });
    expect(response.status).toBe(201);
    expect(await getMessages(call)).toMatchObject([{ ...message, report: "YgsTds6M5EYnXXmb" }]);
  });

  it("needs an address to answer and something to answer", async () => {
    expect((await send({ ...message, email: "nobody" })).status).toBe(400);
    expect((await send({ ...message, message: "   " })).status).toBe(400);
    expect((await send({ ...message, message: "x".repeat(4_001) })).status).toBe(400);
    expect((await send({ ...message, report: "../admin" })).status).toBe(400);
    expect(await getMessages(call)).toEqual([]);
  });

  it("takes five a day from one network", async () => {
    for (let n = 0; n < 5; n += 1) expect((await send(message)).status).toBe(201);
    expect((await send(message)).status).toBe(429);
    expect((await send(message, { ip: "203.0.113.2" })).status).toBe(201);
    expect(await getMessages(call)).toHaveLength(6);
  });

  it("is refused from another site", async () => {
    expect((await send(message, { origin: "https://elsewhere.test" })).status).toBe(403);
  });
});
