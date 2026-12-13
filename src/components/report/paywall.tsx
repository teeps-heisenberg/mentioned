"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { Locked } from "@/components/marks";
import { track } from "@/lib/analytics";
import { PRICE } from "@/lib/products";
import { Confirming, Problem, TEST_CARD, useStripePage } from "./buy";
import type { PurchaseStep } from "./use-purchase";

/** What paying adds. The bars cover nothing: the server never sends what is not paid for. */
const LOCKED = [
  { label: "Claude, all 20 questions", width: "86%" },
  { label: "Gemini, all 20 questions, without web search", width: "64%" },
  { label: "ChatGPT, 15 more questions", width: "78%" },
  { label: "What to fix first", width: "100%" },
];

export function Paywall({
  publicId,
  facts,
  step,
  withTracker,
  onLeave,
}: {
  publicId: string;
  facts: string[];
  step: PurchaseStep;
  /** Off for someone who already has one and only needs to update their card. */
  withTracker: boolean;
  onLeave: () => void;
}) {
  const waiting = step === "confirming" || step === "slow";
  const section = useRef<HTMLElement>(null);

  // It appears above the answers when the last one lands. Most browsers keep a reader's place by
  // themselves; this does it for those that cannot.
  useLayoutEffect(() => {
    if (CSS.supports("overflow-anchor", "auto")) return;
    const box = section.current?.getBoundingClientRect();
    if (box && box.top < 0) window.scrollBy({ top: box.height, behavior: "instant" });
  }, []);

  // Back from the payment page: start where the news is.
  const back = useRef(step !== "none");
  useEffect(() => {
    if (back.current) section.current?.scrollIntoView({ behavior: "instant" });
    back.current = false;
  }, []);

  return (
    <section ref={section} className="bg-paper-sunk" aria-labelledby="full-title">
      <div className="page grid gap-x-12 gap-y-10 py-16 lg:grid-cols-12 lg:py-20">
        <div className="lg:col-span-7">
          <h2 id="full-title" className="max-w-[16em] text-title font-extrabold text-balance">
            See what Claude and Gemini say, and what to fix first
          </h2>
          {facts.length > 0 ? (
            <ul className="mt-6 max-w-[36em] space-y-2">
              {facts.map((fact) => (
                <li key={fact}>{fact}</li>
              ))}
            </ul>
          ) : null}
          <div className="mt-8">
            {waiting ? (
              <Confirming slow={step === "slow"} onLeave={onLeave} />
            ) : (
              <Buy publicId={publicId} withTracker={withTracker} />
            )}
          </div>
          {step === "cancelled" ? (
            <p role="status" className="mt-4 font-semibold">
              No payment was taken.
            </p>
          ) : null}
        </div>
        <dl className="lg:col-span-5">
          {LOCKED.map(({ label, width }) => (
            <div key={label} className="border-t border-line py-4">
              <dt>{label}</dt>
              <dd className="mt-2">
                <Locked label="Locked" width={width} />
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

function Buy({ publicId, withTracker }: { publicId: string; withTracker: boolean }) {
  const { opening, problem, open } = useStripePage(publicId);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const seen = new IntersectionObserver((entries) => {
      if (!entries.some(({ isIntersecting }) => isIntersecting)) return;
      track("paywall_viewed", {});
      seen.disconnect();
    });
    if (button.current) seen.observe(button.current);
    return () => seen.disconnect();
  }, []);

  return (
    <>
      <button
        ref={button}
        type="button"
        className="button w-full sm:w-auto"
        disabled={opening !== null}
        aria-busy={opening === "report"}
        onClick={() => open("report")}
      >
        {opening === "report" ? "Opening the payment page" : `Get the full report, ${PRICE.report}`}
      </button>
      {withTracker ? (
        <p className="mt-2 max-w-[36em]">
          <button
            type="button"
            className="link min-h-11 text-left font-semibold"
            disabled={opening !== null}
            onClick={() => open("tracker")}
          >
            {opening === "tracker"
              ? "Opening the payment page"
              : `Or the full report every week, ${PRICE.tracker} a month`}
          </button>
        </p>
      ) : null}
      <Problem>{problem}</Problem>
      <p className="mt-4 max-w-[36em] text-quiet">No account needed. {TEST_CARD}</p>
    </>
  );
}
