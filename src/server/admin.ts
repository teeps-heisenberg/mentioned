import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { readCookie } from "./visitor";

const ADMIN_COOKIE = "admin";
const TWELVE_HOURS_SECONDS = 60 * 60 * 12;

/**
 * Lets one browser see the costs page for twelve hours. The cookie holds when it ends and our
 * signature over that, never the word itself. Our own secret is part of the signature, so a guessed
 * word can only be tried on the form, which counts. Changing the word signs everybody out.
 */
export function adminCookie(word: string, secret: string, now = Date.now()): string {
  const ends = now + TWELVE_HOURS_SECONDS * 1_000;
  return cookie(`${ends}.${sign(ends, word, secret)}`, TWELVE_HOURS_SECONDS);
}

export const endedAdminCookie = () => cookie("", 0);

export function isAdmin(
  cookieHeader: string | null,
  word: string,
  secret: string,
  now = Date.now(),
): boolean {
  const [ends, signature] = readCookie(cookieHeader, ADMIN_COOKIE)?.split(".") ?? [];
  if (!ends || !signature || !/^\d{13}$/.test(ends)) return false;
  return same(signature, sign(Number(ends), word, secret)) && Number(ends) > now;
}

/** Both sides are hashed, so the comparison takes the same time whatever was sent. */
export function same(a: string, b: string): boolean {
  const hash = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(hash(a), hash(b));
}

function sign(ends: number, word: string, secret: string): string {
  return createHmac("sha256", secret).update(`admin:${ends}:${word}`).digest("base64url");
}

function cookie(value: string, seconds: number): string {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${ADMIN_COOKIE}=${value}; Path=/admin; Max-Age=${seconds}; HttpOnly; SameSite=Lax${secure}`;
}
