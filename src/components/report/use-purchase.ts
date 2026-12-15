"use client";

import { useEffect, useState } from "react";
import type { Product } from "@/lib/entitlement-rules";
import { accessSchema, type Access } from "@/lib/report-view";

const FAST_MS = 1_500;
const SLOW_MS = 5_000;
const SLOW_AFTER_MS = 30_000;
const GIVE_UP_AFTER_MS = 10 * 60_000;
/** The event from Stripe is usually here before the buyer is. When it is not, our server asks Stripe. */
const ASK_STRIPE_AFTER_MS = [4_000, 30_000];

export type Returned = "success" | "cancelled" | null;
export type PurchaseStep = "none" | "confirming" | "slow" | "cancelled" | "paid";

/**
 * What the buyer sees after the payment page. Coming back proves nothing, so the page asks our
 * server until Stripe itself has confirmed the payment there.
 */
export function usePurchase(
  publicId: string,
  initial: Access,
  returned: Returned,
  product: Product,
  onPaid: () => void,
) {
  const hadReport = initial.report;
  const [access, setAccess] = useState(initial);
  const [step, setStep] = useState<PurchaseStep>(() => {
    if (returned === null) return "none";
    // The payment can reach our server before the buyer is back.
    if (initial[product]) return returned === "success" ? "paid" : "none";
    return returned === "success" ? "confirming" : "cancelled";
  });
  const waiting = step === "confirming" || step === "slow";

  // The note has been read or the wait is over. A refresh should show the plain report.
  useEffect(() => {
    if (returned && !waiting) window.history.replaceState(null, "", window.location.pathname);
  }, [returned, waiting]);

  useEffect(() => {
    if (!waiting) return;
    const started = Date.now();
    const stop = new AbortController();
    const sessionId = new URLSearchParams(window.location.search).get("session_id");
    const askAt = sessionId ? [...ASK_STRIPE_AFTER_MS] : [];
    let timer: ReturnType<typeof setTimeout>;

    async function look() {
      if (askAt[0] !== undefined && Date.now() - started > askAt[0]) {
        askAt.shift();
        // Whatever comes of it, the next line finds out what we may open.
        await fetch("/api/stripe/confirm", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ sessionId }),
          signal: AbortSignal.any([stop.signal, AbortSignal.timeout(20_000)]),
        }).catch(() => null);
        if (stop.signal.aborted) return;
      }
      const found = await fetch(`/api/audits/${publicId}/entitlement`, {
        signal: AbortSignal.any([stop.signal, AbortSignal.timeout(10_000)]),
      })
        .then((response) => response.json())
        .then((json: unknown) => accessSchema.parse(json))
        .catch(() => null);
      if (stop.signal.aborted) return;
      if (found?.[product]) {
        // A tracker added to a finished report changes what the server sends, and nothing is made.
        // The address still says they come from the payment page, so they get the same welcome.
        if (hadReport) return window.location.replace(window.location.href);
        setAccess(found);
        setStep("none");
        onPaid();
        return;
      }
      const waited = Date.now() - started;
      if (waited > SLOW_AFTER_MS) setStep("slow");
      if (waited < GIVE_UP_AFTER_MS) timer = setTimeout(look, waited > SLOW_AFTER_MS ? SLOW_MS : FAST_MS);
    }

    void look();
    return () => {
      stop.abort();
      clearTimeout(timer);
    };
  }, [waiting, publicId, product, hadReport, onPaid]);

  return { access, step, leave: () => setStep("none") };
}
