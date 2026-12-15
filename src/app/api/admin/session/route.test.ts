import { beforeEach, describe, expect, it, vi } from "vitest";
import { isAdmin } from "@/server/admin";
import { createLocalDatabase } from "@/server/local-database";
import { DELETE as signOut, POST as signIn } from "./route";

const WORD = "only-for-this-test-0123456789";
const { services } = vi.hoisted(() => ({ services: { current: {} as Record<string, unknown> } }));
vi.mock("@/server/services", () => ({ appServices: async () => services.current }));

const context = { params: Promise.resolve({}) };
const request = (method: string, body?: unknown, ip = "203.0.113.1") =>
  new Request("https://mentioned.test/api/admin/session", {
    method,
    headers: { origin: "https://mentioned.test", host: "mentioned.test", "x-forwarded-for": ip },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
const tryWord = (token: string, ip?: string) => signIn(request("POST", { token }, ip), context);

beforeEach(async () => {
  for (const level of ["log", "warn"] as const) vi.spyOn(console, level).mockImplementation(() => {});
  const { call } = await createLocalDatabase();
  services.current = { call, hashSecret: "a".repeat(32), adminToken: WORD };
}, 30_000);

describe("signing in to the costs page", () => {
  it("gives a cookie that opens the page, and does not hold the word", async () => {
    const response = await tryWord(WORD);
    expect(response.status).toBe(200);
    const cookie = response.headers.get("set-cookie") ?? "";
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("SameSite=Lax");
    expect(cookie).toContain("Path=/admin");
    expect(cookie).not.toContain(WORD);
    expect(isAdmin(cookie.split(";")[0] ?? "", WORD, "a".repeat(32))).toBe(true);
  });

  it("refuses a wrong word", async () => {
    const response = await tryWord("wrong");
    expect(response.status).toBe(401);
    expect(response.headers.get("set-cookie")).toBeNull();
  });

  it("stops listening after ten tries in a day, even to the right word", async () => {
    for (let n = 0; n < 10; n += 1) expect((await tryWord("wrong")).status).toBe(401);
    expect((await tryWord(WORD)).status).toBe(429);
    expect((await tryWord(WORD, "203.0.113.2")).status).toBe(200);
  });

  it("does not exist when no word is set", async () => {
    services.current.adminToken = undefined;
    expect((await tryWord("")).status).toBe(404);
  });

  it("is refused from another site", async () => {
    const foreign = new Request("https://mentioned.test/api/admin/session", {
      method: "POST",
      headers: { origin: "https://elsewhere.test", host: "mentioned.test" },
      body: JSON.stringify({ token: WORD }),
    });
    expect((await signIn(foreign, context)).status).toBe(403);
  });

  it("signs out by ending the cookie", async () => {
    const response = await signOut(request("DELETE"), context);
    expect(response.headers.get("set-cookie")).toMatch(/^admin=; .*Max-Age=0/);
  });
});
