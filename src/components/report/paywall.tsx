"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { z } from "zod";
import { Locked } from "@/components/marks";
import { track, visitId } from "@/lib/analytics";
import { postJson } from "@/lib/api-client";
import { PRICE } from "@/lib/products";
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
  onLeave,
}: {
  publicId: string;
  facts: string[];
  step: PurchaseStep;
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
            {waiting ? <Confirming slow={step === "slow"} onLeave={onLeave} /> : <Buy publicId={publicId} />}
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

function Buy({ publicId }: { publicId: string }) {
  const [pending, setPending] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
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

  // The browser's back button can bring this page back exactly as it was left: still opening.
  useEffect(() => {
    const ready = () => setPending(false);
    window.addEventListener("pageshow", ready);
    return () => window.removeEventListener("pageshow", ready);
  }, []);

  async function buy() {
    setPending(true);
    setProblem(null);
    track("checkout_started", { product: "report" });
    const result = await postJson(
      "/api/stripe/checkout",
      { publicId, product: "report", visitId: await visitId() },
      z.object({ url: z.string().min(1) }),
    );
    if (result.ok) return window.location.assign(result.data.url);
    setProblem(result.message);
    setPending(false);
  }

  return (
    <>
      <button
        ref={button}
        type="button"
        className="button w-full sm:w-auto"
        disabled={pending}
        aria-busy={pending}
        onClick={buy}
      >
        {pending ? "Opening the payment page" : `Get the full report, ${PRICE.report}`}
      </button>
      {problem ? (
        <p role="alert" className="mt-3 font-semibold text-instead">
          {problem}
        </p>
      ) : null}
      <p className="mt-4 max-w-[36em] text-quiet">
        One payment, no account. This is a test checkout, so no money moves: use card 4242 4242 4242
        4242, any future date and any three digits.
      </p>
    </>
  );
}

function Confirming({ slow, onLeave }: { slow: boolean; onLeave: () => void }) {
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
