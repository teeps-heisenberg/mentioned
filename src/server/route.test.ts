import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { AppError } from "./errors";
import { route } from "./route";

const noParams = { params: Promise.resolve({}) };

function post(body: unknown, headers: Record<string, string> = {}) {
  return new Request("https://mentioned.test/api/things", {
    method: "POST",
    headers: { "content-type": "application/json", origin: "https://mentioned.test", ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

describe("route", () => {
  let logged: string[];

  beforeEach(() => {
    logged = [];
    const capture = (line: unknown) => void logged.push(String(line));
    vi.spyOn(console, "log").mockImplementation(capture);
    vi.spyOn(console, "warn").mockImplementation(capture);
    vi.spyOn(console, "error").mockImplementation(capture);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("passes parsed params and body to the handler", async () => {
    const handler = route(
      { params: z.object({ id: z.string() }), body: z.object({ name: z.string() }) },
      async ({ params, body }) => Response.json({ id: params.id, name: body.name }),
    );

    const response = await handler(post({ name: "Acme", ignored: true }), {
      params: Promise.resolve({ id: "abc" }),
    });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ id: "abc", name: "Acme" });
  });

  it("answers 400 invalid_input when the body has the wrong shape", async () => {
    const run = vi.fn();
    const handler = route({ body: z.object({ name: z.string() }) }, run);

    const response = await handler(post({ name: 42 }), noParams);

    expect(response.status).toBe(400);
    expect((await response.json()).error.code).toBe("invalid_input");
    expect(run).not.toHaveBeenCalled();
  });

  it("answers 400 invalid_input when the body is not JSON", async () => {
    const handler = route({ body: z.object({}) }, async () => Response.json({}));

    const response = await handler(post("{not json"), noParams);

    expect(response.status).toBe(400);
    expect((await response.json()).error.code).toBe("invalid_input");
  });

  it("keeps the code, status and message of an AppError", async () => {
    const handler = route({}, async () => {
      throw new AppError("rate_limited", "You have used today's 3 free checks.");
    });

    const response = await handler(post({}), noParams);

    expect(response.status).toBe(429);
    expect((await response.json()).error).toMatchObject({
      code: "rate_limited",
      message: "You have used today's 3 free checks.",
    });
  });

  it("hides the detail of an unknown error and gives a request id", async () => {
    const handler = route({}, async () => {
      throw new Error('relation "audits" does not exist');
    });

    const response = await handler(post({}), noParams);
    const text = await response.text();

    expect(response.status).toBe(500);
    expect(text).not.toContain("audits");
    const { error } = JSON.parse(text);
    expect(error.code).toBe("internal");
    expect(error.requestId).toMatch(/^[0-9a-f-]{36}$/);
    expect(logged).toHaveLength(1);
    expect(logged[0]).toContain(error.requestId);
  });

  it("refuses a state-changing request from another site", async () => {
    const run = vi.fn();
    const handler = route({}, run);

    const response = await handler(post({}, { origin: "https://evil.test" }), noParams);

    expect(response.status).toBe(403);
    expect((await response.json()).error.code).toBe("forbidden_origin");
    expect(run).not.toHaveBeenCalled();
  });

  it("refuses a state-changing request with no Origin header", async () => {
    const handler = route({}, async () => Response.json({}));
    const request = new Request("https://mentioned.test/api/things", { method: "POST" });

    expect((await handler(request, noParams)).status).toBe(403);
  });

  it("lets a signed webhook skip the Origin check", async () => {
    const handler = route({ checkOrigin: false }, async () => Response.json({ ok: true }));
    const request = new Request("https://mentioned.test/api/hook", { method: "POST" });

    expect((await handler(request, noParams)).status).toBe(200);
  });
});
