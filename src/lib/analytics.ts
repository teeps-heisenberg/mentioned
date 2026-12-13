import type { PostHog } from "posthog-js";
import { cleanEvent, type AnalyticsEvents } from "./analytics-rules";

const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;
const host = process.env.NEXT_PUBLIC_POSTHOG_HOST;

let client: Promise<PostHog | null> | undefined;

/** Loaded after the page works, and only when a project is set up. */
async function load(): Promise<PostHog | null> {
  if (!token || !host) return null;
  const { default: posthog } = await import("posthog-js");
  posthog.init(token, {
    api_host: host,
    defaults: "2026-08-30",
    before_send: cleanEvent,
    // No cookie. The id lasts as long as the tab, which is long enough to follow one purchase.
    persistence: "sessionStorage",
    person_profiles: "never",
    // We send our own few events and nothing else.
    autocapture: false,
    capture_pageview: false,
    capture_pageleave: false,
    capture_heatmaps: false,
    capture_dead_clicks: false,
    capture_exceptions: false,
    capture_performance: false,
    disable_session_recording: true,
    disable_surveys: true,
    disable_external_dependency_loading: true,
    advanced_disable_flags: true,
  });
  return posthog;
}

/** Counts a step. Never throws and never holds anything up: the product works without it. */
export function track<E extends keyof AnalyticsEvents>(event: E, properties: AnalyticsEvents[E]) {
  if (typeof window === "undefined") return;
  client ??= load().catch(() => null);
  void client.then((posthog) => posthog?.capture(event, properties));
}

/** Joins a payment, which only the server sees, to this visit. Never worth waiting long for. */
export async function visitId(): Promise<string | null> {
  const late = new Promise<null>((resolve) => setTimeout(() => resolve(null), 500));
  return (await Promise.race([client ?? null, late]))?.get_distinct_id() ?? null;
}

let submittedAt: number | undefined;
const reached = new Set<string>();

/** Starts the clock for how long a visitor waits. It survives moving to the report page. */
export function trackSubmit(source: AnalyticsEvents["url_submitted"]["source"]) {
  submittedAt = performance.now();
  reached.clear();
  track("url_submitted", { source });
}

/** Counts a step of the wait once. Someone who only opened the link is not waiting. */
export function trackWait(step: "profile_shown" | "first_result_seen") {
  if (submittedAt === undefined || reached.has(step)) return;
  reached.add(step);
  track(step, { ms_since_submit: Math.round(performance.now() - submittedAt) });
}
