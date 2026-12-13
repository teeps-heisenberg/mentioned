import { describe, expect, it } from "vitest";
import { identify, newVisitorCookie } from "./visitor";

const secret = "a-secret-for-tests-that-is-long-enough";
const request = (headers: Record<string, string>) => new Request("https://x.com", { headers });

describe("identify", () => {
  it("finds the same device again from the cookie we set, and never stores the raw value", () => {
    const { cookie, deviceHash } = newVisitorCookie(secret);
    const pair = cookie.split(";")[0] ?? "";
    const visitor = identify(request({ cookie: `other=1; ${pair}` }), secret);
    expect(visitor.deviceHash).toBe(deviceHash);
    expect(deviceHash).not.toContain(pair.split("=")[1]);
  });

  it("sets a cookie scripts cannot read", () => {
    const { cookie } = newVisitorCookie(secret);
    expect(cookie).toMatch(/HttpOnly/);
    expect(cookie).toMatch(/SameSite=Lax/);
  });

  it.each([{}, { cookie: "device=short" }, { cookie: "device=" }])(
    "has no device for %o",
    (headers) => {
      expect(identify(request(headers as Record<string, string>), secret).deviceHash).toBeNull();
    },
  );

  it("uses the address Vercel vouches for over one the client could send", () => {
    const real = identify(request({ "x-vercel-forwarded-for": "1.2.3.4" }), secret);
    const both = identify(
      request({ "x-vercel-forwarded-for": "1.2.3.4", "x-forwarded-for": "9.9.9.9" }),
      secret,
    );
    expect(both.ipHash).toBe(real.ipHash);
    expect(real.ipHash).not.toContain("1.2.3.4");
  });

  it("treats addresses in one home IPv6 network as one visitor", () => {
    const hash = (ip: string) => identify(request({ "x-forwarded-for": ip }), secret).ipHash;
    expect(hash("2001:db8:1:2:aaaa::1")).toBe(hash("2001:db8:1:2:bbbb::2"));
    expect(hash("2001:db8:1:2::1")).not.toBe(hash("2001:db8:1:3::1"));
  });
});
