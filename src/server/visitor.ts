import "server-only";
import { createHmac, randomBytes } from "node:crypto";

export const DEVICE_COOKIE = "device";
const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

export type Visitor = { deviceHash: string | null; ipHash: string };

/** Who is asking, as keyed hashes. The raw cookie and address are never stored or logged. */
export function identify(request: Request, secret: string): Visitor {
  const token = readCookie(request.headers.get("cookie"), DEVICE_COOKIE);
  return { deviceHash: hashDevice(token, secret), ipHash: hash("ip", clientNetwork(request), secret) };
}

/**
 * One cookie from the header a browser sent. The name can hold part of an address, so it is
 * compared as it is and never read as a pattern.
 */
export function readCookie(header: string | null, name: string): string | undefined {
  const start = `${name}=`;
  return header
    ?.split(";")
    .map((pair) => pair.trim())
    .find((pair) => pair.startsWith(start))
    ?.slice(start.length);
}

export function hashDevice(token: string | undefined, secret: string): string | null {
  return token && /^[\w-]{43}$/.test(token) ? hash("device", token, secret) : null;
}

export function newVisitorCookie(secret: string): { cookie: string; deviceHash: string } {
  const token = randomBytes(32).toString("base64url");
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return {
    cookie: `${DEVICE_COOKIE}=${token}; Path=/; Max-Age=${ONE_YEAR_SECONDS}; HttpOnly; SameSite=Lax${secure}`,
    deviceHash: hash("device", token, secret),
  };
}

function hash(purpose: string, value: string, secret: string): string {
  return createHmac("sha256", secret).update(`${purpose}:${value}`).digest("base64url");
}

/**
 * Vercel's docs promise that it overwrites x-forwarded-for, so it cannot be made up there. One
 * home connection has billions of IPv6 addresses, so those count by their network.
 */
function clientNetwork(request: Request): string {
  const header = request.headers.get("x-forwarded-for");
  const address = header?.split(",")[0]?.trim() || "unknown";
  if (!address.includes(":") || address.includes(".")) return address;
  const [head = ""] = address.split("::");
  return [...head.split(":"), "0", "0", "0", "0"].slice(0, 4).join(":");
}
