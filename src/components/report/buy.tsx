"use client";

import { useEffect, useState } from "react";
import { z } from "zod";
import { track, visitId } from "@/lib/analytics";
import { postJson } from "@/lib/api-client";
import type { Product } from "@/lib/entitlement-rules";

const address = z.object({ url: z.string().min(1) });

/** Opens one of Stripe's pages. `opening` names the button that was pressed until it is there. */
export function useStripePage(publicId: string) {
  const [opening, setOpening] = useState<Product | "billing" | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  // The browser's back button can bring this page back exactly as it was left: still opening.
  useEffect(() => {
    const ready = () => setOpening(null);
    window.addEventListener("pageshow", ready);
    return () => window.removeEventListener("pageshow", ready);
  }, []);

  async function open(what: Product | "billing") {
    setOpening(what);
    setProblem(null);
    if (what !== "billing") track("checkout_started", { product: what });
    const result =
      what === "billing"
        ? await postJson("/api/stripe/portal", { publicId }, address)
        : await postJson(
            "/api/stripe/checkout",
            { publicId, product: what, visitId: await visitId() },
            address,
          );
    if (result.ok) return window.location.assign(result.data.url);
    setProblem(result.message);
    setOpening(null);
  }

  return { opening, problem, open };
}

export function Problem({ children }: { children: string | null }) {
  return children ? (
    <p role="alert" className="mt-3 max-w-[36em] font-semibold text-instead">
      {children}
    </p>
  ) : null;
}

/** What the buyer reads after coming back, until our server knows about the payment. */
export function Confirming({ slow, onLeave }: { slow: boolean; onLeave: () => void }) {
  return (
    <div role="status">
      <p className="text-lead font-bold">{slow ? "Still confirming" : "Confirming your payment"}</p>
      <p className="mt-1 max-w-[36em]">
        {slow
          ? "This page will unlock by itself. You can also refresh it."
          : "This takes a few seconds. You can keep reading."}
      </p>
      {slow ? (
        <button type="button" className="link mt-2 min-h-11 font-semibold" onClick={onLeave}>
          I did not pay
        </button>
      ) : null}
    </div>
  );
}

/** For a buyer who came back without paying, perhaps because Stripe refused a real card. */
export function NotPaid() {
  return (
    <div role="status" className="mt-4 max-w-[36em]">
      <p className="font-semibold">No payment was taken.</p>
      <p className="mt-1">
        Was your card refused? Payments are still in test mode, so real cards do not work yet. To
        try it, use <span className="whitespace-nowrap tabular-nums">4242 4242 4242 4242</span>, any
        future date and any three digits.
      </p>
    </div>
  );
}
