import { PRICE } from "@/lib/products";
import { Locked } from "./marks";

type Cell = string | null;

const PLANS = [
  { name: "Free check", price: "$0", unit: "no account" },
  { name: "Full report", price: PRICE.report, unit: "once" },
  { name: "Tracker", price: PRICE.tracker, unit: "a month" },
] as const;

/** `null` means the plan does not include it, and the table shows an ink bar. */
const ROWS: { label: string; cells: readonly [Cell, Cell, Cell] }[] = [
  { label: "Buyer questions", cells: ["5", "20", "20, every week"] },
  {
    label: "Assistants asked",
    cells: ["ChatGPT", "ChatGPT, Claude and Gemini", "ChatGPT, Claude and Gemini"],
  },
  { label: "Every answer in full", cells: ["Yes", "Yes", "Yes"] },
  { label: "Who was named instead", cells: ["Yes", "Yes, side by side", "Yes, side by side"] },
  { label: "What to fix first", cells: [null, "Yes", "Yes, updated weekly"] },
  { label: "How your count changes", cells: [null, null, "Yes"] },
];

function CellValue({ value, label }: { value: Cell; label: string }) {
  if (value !== null) return value;
  return <Locked label={`${label}: not included`} width="min(5.5rem, 100%)" />;
}

/** The three ways to use Mentioned. A bar means the same here as in a report: locked. */
export function Plans() {
  return (
    <>
      <table className="hidden w-full table-fixed border-collapse text-left md:table">
        <caption className="sr-only">What each plan includes</caption>
        <thead>
          <tr className="align-bottom">
            <td className="w-[25%]" />
            {PLANS.map((plan) => (
              <th key={plan.name} scope="col" className="pb-6 pr-6 font-normal">
                <span className="block font-semibold">{plan.name}</span>
                <span className="mr-1.5 text-title font-extrabold tabular-nums">{plan.price}</span>
                <span className="text-quiet">{plan.unit}</span>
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
                <td key={PLANS[index]?.name} className="py-4 pr-6">
                  <CellValue value={value} label={row.label} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>

      <div className="space-y-12 md:hidden">
        {PLANS.map((plan, index) => (
          <section key={plan.name} aria-label={plan.name}>
            <h3 className="font-semibold">{plan.name}</h3>
            <p>
              <span className="mr-1.5 text-title font-extrabold tabular-nums">{plan.price}</span>
              <span className="text-quiet">{plan.unit}</span>
            </p>
            <dl className="mt-3">
              {ROWS.map((row) => (
                <div
                  key={row.label}
                  className="grid grid-cols-2 gap-4 border-t border-line py-3 text-small"
                >
                  <dt className="text-quiet">{row.label}</dt>
                  <dd>
                    <CellValue value={row.cells[index] ?? null} label={row.label} />
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
      <p className="mt-6 max-w-[40em] text-small text-quiet">
        ChatGPT and Claude search the web before they answer. Gemini answers from what it already
        knows.
      </p>
    </>
  );
}
