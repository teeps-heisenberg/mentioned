"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { AnswerMap } from "@/components/answer-map";
import { track } from "@/lib/analytics";
import { ASSISTANTS, FULL_QUESTIONS, mapRows } from "@/lib/answer-map";
import { PRICE } from "@/lib/products";
import { MODEL_LABEL, type QuestionView } from "@/lib/report-view";
import { Confirming, Problem, TestCard, useStripePage } from "./buy";
import type { PurchaseStep } from "./use-purchase";

export function Paywall({
  publicId,
  facts,
  questions,
  step,
  withTracker,
  onLeave,
}: {
  publicId: string;
  facts: string[];
  questions: readonly QuestionView[];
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
    <section ref={section} className="no-print bg-paper-sunk" aria-labelledby="full-title">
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
        <StillToAsk questions={questions} />
      </div>
    </section>
  );
}

/**
 * The map of a full report with only the free answers in it. Nothing is hidden behind the empty
 * boxes: those questions have not been asked.
 */
function StillToAsk({ questions }: { questions: readonly QuestionView[] }) {
  const rows = mapRows(questions, ASSISTANTS, FULL_QUESTIONS);
  const seen = rows.reduce((sum, { answered }) => sum + answered, 0);
  return (
    <div className="min-w-0 lg:col-span-5">
      <p className="text-lead leading-snug font-bold">
        You have seen {seen} of {rows.length * FULL_QUESTIONS} answers
      </p>
      <AnswerMap
        rows={rows.map(({ model, cells, answered }) => ({
          name: MODEL_LABEL[model],
          cells: cells.map((cell) => ({ state: cell.state === "pending" ? "unasked" : cell.state })),
          count: `${answered} of ${FULL_QUESTIONS}`,
        }))}
      />
      <p className="mt-4 text-small text-quiet">
        The list of fixes is written from all of them. Gemini answers without searching the web.
      </p>
    </div>
  );
}

/** The same offer again, for a reader who has been through all the answers. */
export function PaywallAgain({ publicId }: { publicId: string }) {
  return (
    <section className="no-print page py-16 lg:py-20" aria-labelledby="again-title">
      <h2 id="again-title" className="max-w-[18em] text-title font-extrabold">
        Now see what to fix first
      </h2>
      <p className="mt-6 max-w-[40em]">
        We write 15 more questions, ask all 20 on ChatGPT, Claude and Gemini, and turn the answers
        that left you out into a list of fixes.
      </p>
      <div className="mt-8">
        <Buy publicId={publicId} withTracker={false} />
      </div>
    </section>
  );
}

/** Reports whose price was seen. The offer is on the page twice and counted once. */
const seenPrices = new Set<string>();

function Buy({ publicId, withTracker }: { publicId: string; withTracker: boolean }) {
  const { opening, problem, open } = useStripePage(publicId);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const seen = new IntersectionObserver((entries) => {
      if (!entries.some(({ isIntersecting }) => isIntersecting)) return;
      if (!seenPrices.has(publicId)) track("paywall_viewed", {});
      seenPrices.add(publicId);
      seen.disconnect();
    });
    if (button.current) seen.observe(button.current);
    return () => seen.disconnect();
  }, [publicId]);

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
      <p className="mt-4 max-w-[36em] text-quiet">
        No account needed. <TestCard />
      </p>
    </>
  );
}
