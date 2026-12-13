import type { Product } from "./entitlement-rules";

/**
 * What may leave the browser. A report link is the only key to a report, so no address, page
 * title or referrer is ever sent. Both lists say what is allowed, so a new version of the library
 * that collects something else sends nothing more.
 */

export type ReferrerType = "direct" | "internal" | "search" | "assistant" | "social" | "other";

export type AnalyticsEvents = {
  landed: { referrer_type: ReferrerType };
  url_submitted: { source: "typed" | "described" };
  profile_shown: { ms_since_submit: number };
  profile_corrected: Record<never, never>;
  first_result_seen: { ms_since_submit: number };
  score_viewed: { mentioned: number; answered: number };
  report_shared: { method: "copy" | "device" };
  paywall_viewed: Record<never, never>;
  checkout_started: { product: Product };
  full_report_viewed: Record<never, never>;
};

const EVENTS: Record<keyof AnalyticsEvents, true> = {
  landed: true,
  url_submitted: true,
  profile_shown: true,
  profile_corrected: true,
  first_result_seen: true,
  score_viewed: true,
  report_shared: true,
  paywall_viewed: true,
  checkout_started: true,
  full_report_viewed: true,
};

const PROPERTIES = new Set([
  // Needed to accept an event and to join the steps of one visit.
  "token",
  "distinct_id",
  "$device_id",
  "$session_id",
  "$window_id",
  "$insert_id",
  "$time",
  "$lib",
  "$lib_version",
  "$process_person_profile",
  // What kind of device, to spot a step that is broken on phones.
  "$browser",
  "$os",
  "$device_type",
  "$viewport_width",
  // Ours.
  "referrer_type",
  "source",
  "ms_since_submit",
  "mentioned",
  "answered",
  "method",
  "product",
]);

type Captured = { uuid: string; event: string; properties: Record<string, unknown>; timestamp?: Date };

export function cleanEvent(captured: Captured | null): Captured | null {
  if (!captured || !Object.hasOwn(EVENTS, captured.event)) return null;
  const { uuid, event, properties, timestamp } = captured;
  return {
    uuid,
    event,
    properties: Object.fromEntries(
      Object.entries(properties).filter(([name]) => PROPERTIES.has(name)),
    ),
    ...(timestamp ? { timestamp } : {}),
  };
}

const REFERRERS: [ReferrerType, RegExp][] = [
  ["assistant", /(^|\.)(chatgpt\.com|openai\.com|claude\.ai|gemini\.google\.com|perplexity\.ai)$/],
  ["search", /(^|\.)(google\.(com|[a-z]{2}|com?\.[a-z]{2})|bing\.com|duckduckgo\.com|search\.yahoo\.com)$/],
  ["social", /(^|\.)(t\.co|x\.com|twitter\.com|linkedin\.com|lnkd\.in|facebook\.com|reddit\.com|instagram\.com|news\.ycombinator\.com)$/],
];

export function referrerType(referrer: string, ownHost: string): ReferrerType {
  if (!URL.canParse(referrer)) return "direct";
  const { hostname } = new URL(referrer);
  if (hostname === ownHost) return "internal";
  return REFERRERS.find(([, hosts]) => hosts.test(hostname))?.[0] ?? "other";
}
