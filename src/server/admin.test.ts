import { describe, expect, it } from "vitest";
import { adminCookie, isAdmin } from "./admin";

const WORD = "only-for-this-test-0123456789";
const NOW = Date.parse("2026-12-14T09:00:00Z");
const HOUR = 3_600_000;
const header = adminCookie(WORD, NOW).split(";")[0] ?? "";

describe("isAdmin", () => {
  it("lets a signed-in browser in, next to other cookies", () => {
    expect(isAdmin(`device=abc; ${header}`, WORD, NOW + HOUR)).toBe(true);
  });

  it("ends after twelve hours", () => {
    expect(isAdmin(header, WORD, NOW + 12 * HOUR + 1)).toBe(false);
  });

  it("refuses a cookie whose end was moved", () => {
    const [, signature] = header.split(".");
    expect(isAdmin(`admin=${NOW + 999 * HOUR}.${signature}`, WORD, NOW)).toBe(false);
  });

  it("refuses everybody once the word changes", () => {
    expect(isAdmin(header, `${WORD}-new`, NOW)).toBe(false);
  });

  it.each([null, "", "admin=", "admin=1", "admin=.", "admin=abc.def"])("refuses %j", (cookie) => {
    expect(isAdmin(cookie, WORD, NOW)).toBe(false);
  });
});
