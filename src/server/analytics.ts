import "server-only";
import { after } from "next/server";
import { PostHog } from "posthog-node";
import type { Product } from "@/lib/entitlement-rules";
import { logger } from "./logger";

type ServerEvents = {
  payment_succeeded: { product: Product };
  tracker_enabled: Record<never, never>;
};

/**
 * Counts something only the server can be sure of, after the answer has been sent. It is joined
 * to the visit it belongs to, and left out when that is unknown or analytics is not set up.
 */
export function countLater<E extends keyof ServerEvents>(
  visitId: string | null,
  event: E,
  properties: ServerEvents[E],
) {
  const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;
  const host = process.env.NEXT_PUBLIC_POSTHOG_HOST;
  if (!token || !host || !visitId) return;
  after(async () => {
    try {
      const posthog = new PostHog(token, { host, flushAt: 1, flushInterval: 0 });
      posthog.capture({
        distinctId: visitId,
        event,
        properties: { ...properties, $process_person_profile: false },
      });
      await posthog.shutdown();
    } catch (error) {
      logger.warn("analytics_failed", { analyticsEvent: event, error });
    }
  });
}
