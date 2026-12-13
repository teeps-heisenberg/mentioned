"use client";

import { useEffect, useState } from "react";
import { z } from "zod";
import type { Entitlement } from "@/lib/entitlement-rules";

const accessSchema = z.object({ report: z.boolean(), tracker: z.boolean() });

const FAST_MS = 1_500;
const SLOW_MS = 5_000;
const SLOW_AFTER_MS = 30_000;
const GIVE_UP_AFTER_MS = 10 * 60_000;

export type Returned = "success" | "cancelled" | null;
export type PurchaseStep = "none" | "confirming" | "slow" | "cancelled";

/**
 * What the buyer sees after the payment page. Coming back proves nothing, so the page asks our
 * server until the payment itself has been confirmed there.
 */
export function usePurchase(publicId: string, initial: Entitlement, returned: Returned) {
  const [access, setAccess] = useState(initial);
  const [step, setStep] = useState<PurchaseStep>(() => {
    if (initial.report || returned === null) return "none";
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
    let timer: ReturnType<typeof setTimeout>;

    async function look() {
      const found = await fetch(`/api/audits/${publicId}/entitlement`, {
        signal: AbortSignal.any([stop.signal, AbortSignal.timeout(10_000)]),
      })
        .then((response) => response.json())
        .then((json: unknown) => accessSchema.parse(json))
        .catch(() => null);
      if (stop.signal.aborted) return;
      if (found?.report) {
        setAccess(found);
        setStep("none");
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
  }, [waiting, publicId]);

  return { access, step, leave: () => setStep("none") };
}
