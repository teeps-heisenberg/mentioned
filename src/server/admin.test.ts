import { describe, expect, it } from "vitest";
import { adminCookie, isAdmin } from "./admin";

const WORD = "only-for-this-test-0123456789";
const SECRET = "a".repeat(32);
const NOW = Date.parse("2026-12-14T09:00:00Z");
const HOUR = 3_600_000;
const header = adminCookie(WORD, SECRET, NOW).split(";")[0] ?? "";

describe("isAdmin", () => {
  it("lets a signed-in browser in, next to other cookies", () => {
    expect(isAdmin(`device=abc; ${header}`, WORD, SECRET, NOW + HOUR)).toBe(true);
  });

  it("ends after twelve hours", () => {
    expect(isAdmin(header, WORD, SECRET, NOW + 12 * HOUR + 1)).toBe(false);
  });

  it("refuses a cookie whose end was moved", () => {
    const [, signature] = header.split(".");
    expect(isAdmin(`admin=${NOW + 999 * HOUR}.${signature}`, WORD, SECRET, NOW)).toBe(false);
  });

  it("refuses everybody once the word changes", () => {
    expect(isAdmin(header, `${WORD}-new`, SECRET, NOW)).toBe(false);
  });

  it("refuses a cookie made by someone who knows the word but not our secret", () => {
    const guessed = adminCookie(WORD, "b".repeat(32), NOW).split(";")[0] ?? "";
    expect(isAdmin(guessed, WORD, SECRET, NOW)).toBe(false);
  });

  it.each([null, "", "admin=", "admin=1", "admin=.", "admin=abc.def"])("refuses %j", (cookie) => {
    expect(isAdmin(cookie, WORD, SECRET, NOW)).toBe(false);
  });
});
