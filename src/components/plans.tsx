import Link from "next/link";
import type { ReactNode } from "react";
import { PRICE } from "@/lib/products";
import { CheckLink } from "./check-link";

/** `true` is a tick, `false` is "Not included", and words say more than a tick can. */
type Cell = string | boolean;

const PLANS = [
  {
    name: "Free check",
    price: "$0",
    unit: "no account",
    for: "See whether ChatGPT knows you at all.",
    gives: ["5 buyer questions on ChatGPT", "Every answer in full", "Who was named instead of you"],
  },
  {
    name: "Full report",
    price: PRICE.report,
    unit: "once",
    for: "Find out where you are missing and what to do about it.",
    gives: [
      "20 questions on ChatGPT, Claude and Gemini",
      "Every answer in full, side by side",
      "What to fix first, and why",
    ],
  },
  {
    name: "Tracker",
    price: PRICE.tracker,
    unit: "a month",
    for: "See whether your fixes work.",
    gives: [
      "The full report again every week",
      "How your count changes",
      "Check again yourself, once a day",
      "Cancel any time",
    ],
  },
] as const;

const ROWS: { label: string; cells: readonly [Cell, Cell, Cell] }[] = [
  { label: "Buyer questions", cells: ["5", "20", "20, every week"] },
  {
    label: "Assistants asked",
    cells: ["ChatGPT", "ChatGPT, Claude and Gemini", "ChatGPT, Claude and Gemini"],
  },
  { label: "Every answer in full", cells: [true, true, true] },
  { label: "Who was named instead of you", cells: [true, "Side by side", "Side by side"] },
  { label: "What to fix first", cells: [false, true, "Written again every week"] },
  { label: "How your count changes", cells: [false, false, true] },
];

/** The one most people need stands on a sheet. */
const MIDDLE = 1;

function CellValue({ value }: { value: Cell }) {
  if (value === false) return <span className="text-quiet">Not included</span>;
  if (value !== true) return value;
  return (
    <>
      <svg
        aria-hidden="true"
        viewBox="0 0 23 18"
        className="tick"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
      >
        <path d="M1.5 9.5 8 16 21.5 1.5" />
      </svg>
      <span className="sr-only">Included</span>
    </>
  );
}

/** A buyer reads their own free report first, so each way in starts there or shows an example. */
function Start({ plan, wide = false }: { plan: number; wide?: boolean }): ReactNode {
  const size = wide ? "w-full" : "";
  if (plan === 0) return <CheckLink className={`button ${size}`}>Check my website</CheckLink>;
  if (plan === MIDDLE) {
    return (
      <Link href="/example" className={`button button-line ${size}`}>
        See an example
      </Link>
    );
  }
  return <p className="text-quiet">Added from your report, whenever you want it.</p>;
}

export function Plans() {
  return (
    <>
      <table className="hidden w-full table-fixed border-collapse text-left lg:table">
        <caption className="sr-only">What each plan includes</caption>
        <thead>
          <tr className="align-top">
            <td className="w-[22%]" />
            {PLANS.map((plan, index) => (
              <th
                key={plan.name}
                scope="col"
                className={`px-6 pt-8 pb-8 font-normal ${index === MIDDLE ? "bg-paper-sunk" : ""}`}
              >
                <span className="block text-lead leading-snug font-bold">{plan.name}</span>
                <span className="mt-2 block">
                  <span className="mr-1.5 text-title font-extrabold tabular-nums">{plan.price}</span>
                  <span className="text-quiet">{plan.unit}</span>
                </span>
                <span className="mt-3 block max-w-[20em]">{plan.for}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ROWS.map((row) => (
            <tr key={row.label} className="border-t border-line align-top">
              <th scope="row" className="py-4 pr-6 font-normal text-quiet">
                {row.label}
              </th>
              {row.cells.map((value, index) => (
                <td
                  key={PLANS[index]?.name}
                  className={`px-6 py-4 ${index === MIDDLE ? "bg-paper-sunk" : ""}`}
                >
                  <CellValue value={value} />
                </td>
              ))}
            </tr>
          ))}
          <tr className="border-t border-line align-top">
            <td />
            {PLANS.map((plan, index) => (
              <td
                key={plan.name}
                className={`px-6 pt-7 pb-9 ${index === MIDDLE ? "bg-paper-sunk" : ""}`}
              >
                <Start plan={index} />
              </td>
            ))}
          </tr>
        </tbody>
      </table>

      <div className="grid gap-x-8 md:grid-cols-3 lg:hidden">
        {PLANS.map((plan, index) => (
          <section
            key={plan.name}
            aria-label={plan.name}
            className="flex flex-col border-t border-line py-8"
          >
            <h3 className="text-lead leading-snug font-bold">{plan.name}</h3>
            <p className="mt-1">
              <span className="mr-1.5 text-title font-extrabold tabular-nums">{plan.price}</span>
              <span className="text-quiet">{plan.unit}</span>
            </p>
            <p className="mt-2 font-semibold">{plan.for}</p>
            <ul className="mt-3 mb-6 grow space-y-1.5">
              {plan.gives.map((what) => (
                <li key={what} className="flex gap-3">
                  <span className="shrink-0">
                    <CellValue value />
                  </span>
                  {what}
                </li>
              ))}
            </ul>
            <Start plan={index} wide />
          </section>
        ))}
      </div>
    </>
  );
}
