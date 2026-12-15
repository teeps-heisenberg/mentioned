import { describe, expect, it } from "vitest";
import { identify, newVisitorCookie, readCookie } from "./visitor";

const secret = "a-secret-for-tests-that-is-long-enough";
const request = (headers: Record<string, string>) => new Request("https://x.com", { headers });

describe("readCookie", () => {
  it("finds a cookie by its whole name, and the first one wins", () => {
    expect(readCookie("xdevice=1; device=2;device=3", "device")).toBe("2");
    expect(readCookie("device=a=b", "device")).toBe("a=b");
    expect(readCookie("other=1", "device")).toBeUndefined();
    expect(readCookie(null, "device")).toBeUndefined();
  });

  it("does not read a name as a pattern, which could keep the server busy for ever", () => {
    const started = performance.now();
    expect(readCookie(`key_${"a".repeat(60)}`, "key_(a*)*b")).toBeUndefined();
    expect(readCookie("key_(=1", "key_(")).toBe("1");
    expect(performance.now() - started).toBeLessThan(500);
  });
});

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

  it("uses the address Vercel promises to overwrite, and no other", () => {
    const real = identify(request({ "x-forwarded-for": "1.2.3.4" }), secret);
    const both = identify(
      request({ "x-forwarded-for": "1.2.3.4", "x-vercel-forwarded-for": "9.9.9.9" }),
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
