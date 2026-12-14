import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import {
  buyersPurchase,
  entitlementFor,
  ownSubscription,
  trackerEnding,
  type Viewer,
} from "@/lib/entitlement-rules";
import type { Access } from "@/lib/report-view";
import type { CallFunction } from "./database";
import { getPurchases } from "./purchase-store";
import { hashDevice, readCookie, DEVICE_COOKIE } from "./visitor";

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

/**
 * A buyer has no account, so a private link is how they open their report on another device. The
 * link holds the purchase id and our signature over it, so it cannot be guessed or made up, and
 * it stops working when the purchase does.
 */
export function signKey(purchaseId: string, secret: string): string {
  const signature = createHmac("sha256", secret).update(`link:${purchaseId}`).digest("base64url");
  return `${purchaseId}.${signature}`;
}

/** The purchase a key was made for, or null when we did not make it. */
export function readKey(key: string | null | undefined, secret: string): string | null {
  const purchaseId = key?.split(".")[0];
  if (!key || !purchaseId) return null;
  const expected = Buffer.from(signKey(purchaseId, secret));
  const given = Buffer.from(key);
  return given.length === expected.length && timingSafeEqual(given, expected) ? purchaseId : null;
}

/** Remembers an opened private link on this device, for this one report. */
export function keyCookie(publicId: string, key: string): string {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `key_${publicId}=${key}; Path=/; Max-Age=${ONE_YEAR_SECONDS}; HttpOnly; SameSite=Lax${secure}`;
}

/** Who is looking at one report, from the cookies their browser sent. */
export function viewerOf(cookies: string | null, publicId: string, secret: string): Viewer {
  return {
    deviceHash: hashDevice(readCookie(cookies, DEVICE_COOKIE), secret),
    linkPurchaseId: readKey(readCookie(cookies, `key_${publicId}`), secret),
  };
}

/** What this viewer has paid for, and the key to their private link. */
export async function accessTo(
  call: CallFunction,
  publicId: string,
  viewer: Viewer,
  secret: string,
): Promise<Access> {
  const purchases = await getPurchases(call, publicId);
  const bought = buyersPurchase(purchases, viewer);
  const subscription = ownSubscription(purchases, viewer)?.status;
  return {
    ...entitlementFor(purchases, viewer),
    subscription: subscription === "active" || subscription === "past_due" ? subscription : null,
    ending: trackerEnding(purchases, viewer),
    key: bought ? signKey(bought.id, secret) : null,
  };
}
