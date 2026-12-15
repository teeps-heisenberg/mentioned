"use client";

import { useEffect, useRef, useState } from "react";
import { z } from "zod";
import { postJson } from "@/lib/api-client";
import { PRICE } from "@/lib/products";
import type { Access, Check, ReportView } from "@/lib/report-view";
import { changeWords, checkDates, shareOf } from "@/lib/trend";
import { longDate } from "@/lib/words";
import { Confirming, Problem, TestCard, useStripePage } from "./buy";
import type { PurchaseStep } from "./use-purchase";

type Tracked = NonNullable<ReportView["tracker"]>;

/** For someone who tracks: the line, every check behind it, and what happens next. */
export function Tracker({
  publicId,
  tracker,
  running,
  canManage,
  ending,
  justPaid,
  onStarted,
}: {
  publicId: string;
  tracker: Tracked;
  running: boolean;
  canManage: boolean;
  ending: Access["ending"];
  justPaid: boolean;
  onStarted: () => void;
}) {
  const { checks, nextCheckAt, failedCheckAt, checkedToday } = tracker;
  const section = useRef<HTMLElement>(null);

  // The report above looks the same as before they paid, so start at what they bought.
  useEffect(() => {
    if (justPaid) section.current?.scrollIntoView({ behavior: "instant" });
  }, [justPaid]);

  if (checks.length === 0) return null;
  const change = changeWords(checks);
  const last = ending && new Date(ending.at);
  return (
    <section
      ref={section}
      id="count"
      className="scroll-mt-12 bg-paper-sunk"
      aria-labelledby="count-title"
    >
      <div className="page grid gap-x-12 gap-y-10 py-16 lg:grid-cols-12 lg:py-20">
        <div className={change ? "lg:col-span-7" : "lg:col-span-8"}>
          <h2 id="count-title" className="text-title font-extrabold">
            How your count changes
          </h2>
          {justPaid ? (
            <p role="status" className="mt-4 text-lead font-bold">
              Payment confirmed. We check every week from now on.
            </p>
          ) : null}
          <p className="mt-4 max-w-[34em] text-lead">
            {change ?? "The first check is in. A line starts here when there is a second one."}
          </p>
          {change ? <Line checks={checks} /> : null}
          <p className="mt-8 max-w-[40em]">
            We ask the same 20 questions every time. Answers change from day to day, so look at the
            line and not at one step.
          </p>
          {failedCheckAt ? (
            <p className="mt-4 max-w-[40em]">
              The check on {longDate(failedCheckAt)} did not finish, so it is not counted.
            </p>
          ) : null}
          {running ? null : (
            <div className="mt-8">
              {ending ? (
                <p className="mb-4 max-w-[40em] font-semibold">
                  The tracker is cancelled, so no more payments are taken. It runs until{" "}
                  {longDate(ending.at)}.{" "}
                  {ending.keepsReport
                    ? "The full report stays open after that."
                    : "The full report closes then too."}
                </p>
              ) : null}
              {nextCheckAt && (!last || new Date(nextCheckAt) < last) ? (
                <p className="mb-4 max-w-[40em] font-semibold">
                  The next weekly check is on {longDate(nextCheckAt)}. Come back to this page to see
                  it.
                </p>
              ) : null}
              {checkedToday ? (
                <p className="max-w-[40em] text-quiet">
                  You have checked again today. The next one can start after midnight UTC.
                </p>
              ) : (
                <CheckNow publicId={publicId} onStarted={onStarted} />
              )}
              {canManage ? (
                <Manage
                  publicId={publicId}
                  label={ending ? "Keep the tracker" : "Change your card or cancel"}
                />
              ) : null}
            </div>
          )}
        </div>
        {change ? <Every checks={checks} /> : null}
      </div>
    </section>
  );
}

/** One dot for each check, from none of the answers to all of them. The list beside it has every
 * value, so the drawing is left out for screen readers. */
function Line({ checks }: { checks: readonly Check[] }) {
  const dates = checkDates(checks);
  const dots = checks.map((check, index) => ({
    check,
    date: dates[index] ?? "",
    x: (index / (checks.length - 1)) * 100,
    y: shareOf(check) * 100,
  }));
  return (
    <div aria-hidden="true" className="mt-10 grid grid-cols-[auto_1fr] gap-x-4 text-small">
      <div className="flex h-56 flex-col justify-between text-right text-quiet tabular-nums lg:h-64">
        {["100%", "50%", "0%"].map((label) => (
          <span key={label} className="h-0 leading-none">
            <span className="block -translate-y-1/2">{label}</span>
          </span>
        ))}
      </div>
      <div className="relative h-56 lg:h-64">
        {[0, 50, 100].map((line) => (
          <div
            key={line}
            className="absolute inset-x-0 border-t border-line"
            style={{ bottom: `${line}%` }}
          />
        ))}
        {/* Dots are as wide as the space left here, so the first and last stay inside. */}
        <div className="absolute inset-x-5 inset-y-0">
          <svg
            className="absolute inset-0 size-full overflow-visible"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
          >
            <polyline
              points={dots.map(({ x, y }) => `${x},${100 - y}`).join(" ")}
              fill="none"
              stroke="var(--text)"
              strokeWidth="2"
              strokeLinejoin="round"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
          {dots.map(({ check, date, x, y }, index) => (
            <Dot
              key={check.startedAt}
              check={check}
              date={date}
              x={x}
              y={y}
              named={index === 0 || index === dots.length - 1}
              // Its only neighbour is higher, so the line leaves upwards and the words go below.
              below={(dots[index === 0 ? 1 : index - 1]?.y ?? 0) > y}
            />
          ))}
        </div>
      </div>
      <div className="col-start-2 mt-3 flex justify-between gap-x-6 text-quiet">
        <span>{dates[0]}</span>
        <span className="text-right">{dates.at(-1)}</span>
      </div>
    </div>
  );
}

function Dot({
  check,
  date,
  x,
  y,
  named,
  below,
}: {
  check: Check;
  date: string;
  x: number;
  y: number;
  named: boolean;
  below: boolean;
}) {
  // Words stay inside the drawing: not past its sides, its top or its bottom.
  const side = x < 25 ? "left-0" : x > 75 ? "right-0" : "left-1/2 -translate-x-1/2";
  const place = y > 75 || (named && below && y > 20) ? "top-8" : "bottom-8";
  return (
    <div
      className="group absolute size-10 -translate-x-1/2 translate-y-1/2 hover:z-10"
      style={{ left: `${x}%`, bottom: `${y}%` }}
    >
      <span className="absolute inset-3 rounded-full border-2 border-text bg-you group-hover:inset-2.5" />
      <span
        className={`pointer-events-none absolute ${side} ${place} whitespace-nowrap ${
          named ? "group-hover:hidden" : "hidden"
        } px-1 text-body font-bold tabular-nums`}
      >
        {Math.round(y)}%
      </span>
      <span
        className={`pointer-events-none absolute ${side} ${place} hidden bg-paper px-2 py-1 whitespace-nowrap group-hover:block`}
      >
        <span className="font-bold tabular-nums">
          {check.mentionedCount} of {check.answeredCount}
        </span>{" "}
        on {date}
      </span>
    </div>
  );
}

/** Two months of weeks. A tracker that runs for a year has more than fifty. */
const MOST_CHECKS = 8;

function Every({ checks }: { checks: readonly Check[] }) {
  const [all, setAll] = useState(false);
  const dates = checkDates(checks);
  const newest = checks.map((check, index) => ({ check, date: dates[index] })).toReversed();
  return (
    <div className="lg:col-span-5 lg:mt-3">
      <table className="w-full text-left">
        <caption className="pb-3 text-left text-lead font-bold">Every check</caption>
        <thead className="sr-only">
          <tr>
            <th scope="col">Date</th>
            <th scope="col">Answers that mentioned you</th>
          </tr>
        </thead>
        <tbody>
          {(all ? newest : newest.slice(0, MOST_CHECKS)).map(({ check, date }) => (
            <tr key={check.startedAt} className="border-t border-line">
              <th scope="row" className="py-2 pr-4 font-normal">
                {date}
              </th>
              <td className="py-2 text-right font-bold whitespace-nowrap tabular-nums">
                {check.mentionedCount} of {check.answeredCount}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {newest.length > MOST_CHECKS ? (
        <button
          type="button"
          className="no-print link min-h-11 font-semibold"
          onClick={() => setAll(!all)}
        >
          {all ? "Show fewer" : `Show all ${newest.length}`}
        </button>
      ) : null}
    </div>
  );
}

function CheckNow({ publicId, onStarted }: { publicId: string; onStarted: () => void }) {
  const [pending, setPending] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  return (
    <>
      <button
        type="button"
        className="button w-full sm:w-auto"
        disabled={pending}
        aria-busy={pending}
        onClick={async () => {
          setPending(true);
          setProblem(null);
          const result = await postJson(
            `/api/audits/${publicId}/check`,
            {},
            z.object({ publicId: z.string() }),
          );
          setPending(false);
          if (result.ok) onStarted();
          else setProblem(result.message);
        }}
      >
        {pending ? "Starting" : "Check again now"}
      </button>
      <Problem>{problem}</Problem>
    </>
  );
}

function Manage({ publicId, label }: { publicId: string; label: string }) {
  const { opening, problem, open } = useStripePage(publicId);
  return (
    <div className="mt-3">
      <button
        type="button"
        className="link min-h-11 font-semibold"
        disabled={opening !== null}
        onClick={() => open("billing")}
      >
        {opening ? "Opening your billing page" : label}
      </button>
      <Problem>{problem}</Problem>
    </div>
  );
}

/** The last payment failed, so the tracker has stopped. Without this they would not know why. */
export function PaymentLate({ publicId }: { publicId: string }) {
  const { opening, problem, open } = useStripePage(publicId);
  return (
    <div className="mt-8" role="status">
      <p className="max-w-[40em] font-semibold">
        Your last tracker payment did not go through, so the weekly checks have stopped. Update your
        card and they start again.
      </p>
      <button
        type="button"
        className="button mt-4"
        disabled={opening !== null}
        aria-busy={opening !== null}
        onClick={() => open("billing")}
      >
        {opening ? "Opening your billing page" : "Update your card"}
      </button>
      <Problem>{problem}</Problem>
    </div>
  );
}

/** For someone who bought the report once. Shown after the list of fixes, when they have a reason. */
export function TrackerOffer({
  publicId,
  step,
  onLeave,
}: {
  publicId: string;
  step: PurchaseStep;
  onLeave: () => void;
}) {
  const { opening, problem, open } = useStripePage(publicId);
  const waiting = step === "confirming" || step === "slow";
  const section = useRef<HTMLElement>(null);

  // Back from the payment page: start where the news is.
  const back = useRef(step !== "none" && step !== "paid");
  useEffect(() => {
    if (back.current) section.current?.scrollIntoView({ behavior: "instant" });
    back.current = false;
  }, []);

  return (
    <section ref={section} className="no-print page pb-16 lg:pb-24" aria-labelledby="track-title">
      <div className="border-t border-line pt-14 lg:pt-20">
        <h2 id="track-title" className="text-title font-extrabold">
          See if the fixes work
        </h2>
        <p className="mt-6 max-w-[40em]">
          Every week we ask the same 20 questions again, show how your count changes, and write the
          list of fixes again. You can also check again yourself, once a day.
        </p>
        <div className="mt-8">
          {waiting ? (
            <Confirming slow={step === "slow"} onLeave={onLeave} />
          ) : (
            <>
              <button
                type="button"
                className="button w-full max-sm:px-4 sm:w-auto"
                disabled={opening !== null}
                aria-busy={opening !== null}
                onClick={() => open("tracker")}
              >
                {opening ? "Opening the payment page" : `Check every week, ${PRICE.tracker} a month`}
              </button>
              <Problem>{problem}</Problem>
              {step === "cancelled" ? (
                <p role="status" className="mt-4 font-semibold">
                  No payment was taken.
                </p>
              ) : null}
              <p className="mt-4 max-w-[36em] text-quiet">
                Cancel any time. <TestCard />
              </p>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
