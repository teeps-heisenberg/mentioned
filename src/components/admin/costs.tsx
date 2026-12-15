import Link from "next/link";
import type { ReactNode } from "react";
import { freeChecksPaidFor, margins, type AverageCosts } from "@/lib/margin";
import { longDate } from "@/lib/words";
import type { Costs as CostsData } from "@/server/costs";
import type { Message } from "@/server/messages";
import { SignOut } from "./sign-in";

const KINDS = { free: "Free check", full: "Full report", check: "Tracker check" };
const ASSISTANTS = { chatgpt: "ChatGPT", claude: "Claude", gemini: "Gemini" };
const BOUGHT = { report: "the full report", tracker: "the tracker" };

type Row = { id: string; name: ReactNode; detail?: string; cells: ReactNode[] };

/** The owner's page: who wrote, what is left of each sale, and where the rest went. */
export function Costs({
  costs,
  messages,
  days,
  limit,
}: {
  costs: CostsData;
  /** Null when they could not be read. */
  messages: Message[] | null;
  days: number;
  limit: number;
}) {
  const averageOf = (kind: keyof AverageCosts) =>
    costs.runs.find((run) => run.kind === kind)?.average ?? null;
  const averages = { free: averageOf("free"), full: averageOf("full"), check: averageOf("check") };
  const covered = freeChecksPaidFor(averages);

  return (
    <main className="page pt-10 pb-24 lg:pt-16">
      <h1 className="text-title font-extrabold">What it costs and what is left</h1>
      <p className="mt-4 max-w-[34em] text-lead">
        The models cost {dollars(costs.spent)} in the last {days} days, and {dollars(costs.today)} of
        that was today. Free checks stop for the day at {dollars(limit)}.
      </p>
      <p className="mt-3 max-w-[40em]">
        Sold in that time: {counted(costs.sold.report, "full report")} and{" "}
        {counted(costs.sold.tracker, "tracker")}. Running now: {counted(costs.trackers, "tracker")}.
        These are test payments, so no money came in.
      </p>

      <Part title="Messages" note="The latest 50 from the contact page. Answer them by email.">
        <Messages messages={messages} />
      </Part>

      <Part
        title="What is left of each sale"
        note={
          <>
            {covered === null
              ? "The numbers appear when the first reports are finished. "
              : `The rest of one sold report pays for ${counted(covered, "free check")}. `}
            Worked out from the averages below, before Stripe&apos;s fee, hosting and tax.
          </>
        }
      >
        <Table
          head={["Product", "Price", "Cost", "Left"]}
          rows={margins(averages).map(({ name, price, cost, left }) => ({
            id: name,
            name,
            detail: left !== null && left < 0 ? "Sold at a loss" : undefined,
            cells: [
              dollars(price),
              known(cost),
              <strong key="left">
                {left === null
                  ? "Not known"
                  : `${dollars(left)} (${Math.round((left / price) * 100)}%)`}
              </strong>,
            ],
          }))}
        />
      </Part>

      <Part
        title="What each kind of check costs"
        note="Averages count finished ones only. The total also counts those that failed or are still going."
      >
        <Table
          head={["Check", "Average", "Highest", "Total"]}
          empty="Nothing was checked in this time."
          rows={costs.runs.map((run) => ({
            id: run.kind,
            name: KINDS[run.kind],
            detail: `${run.finished} finished${run.failed ? `, ${run.failed} failed` : ""}`,
            cells: [known(run.average), known(run.highest), dollars(run.total)],
          }))}
        />
      </Part>

      <Part
        title="What each assistant costs"
        note="One answer, with its web searches and with us reading it. The rest of a check is reading the site and writing the questions and the fixes."
      >
        <Table
          head={["Assistant", "Searches", "One answer", "Total"]}
          empty="Nothing was asked in this time."
          rows={costs.models.map((model) => ({
            id: model.model,
            name: ASSISTANTS[model.model],
            detail: `${counted(model.asked, "answer")}${model.failed ? `, ${model.failed} failed` : ""}`,
            cells: [model.searches.toFixed(1), dollars(model.average, 4), dollars(model.total)],
          }))}
        />
      </Part>

      <Part
        title="Latest reports"
        note="Everything each one has cost since it was made. The paid part is the full report and every tracker check."
      >
        <Table
          head={["Website", "Free part", "Paid part", "Total"]}
          empty="There are no reports yet."
          rows={costs.reports.map((report) => ({
            id: report.publicId,
            name: (
              <Link href={`/r/${report.publicId}`} prefetch={false} className="link break-words">
                {report.name}
              </Link>
            ),
            detail: [
              longDate(report.workedOn),
              ...(report.bought.length
                ? [`bought ${report.bought.map((product) => BOUGHT[product]).join(" and ")}`]
                : []),
            ].join(", "),
            cells: [
              dollars(report.free),
              report.paid ? dollars(report.paid) : "None",
              dollars(report.free + report.paid),
            ],
          }))}
        />
      </Part>

      <div className="mt-16">
        <SignOut />
      </div>
    </main>
  );
}

function Messages({ messages }: { messages: Message[] | null }) {
  if (!messages) {
    return (
      <p role="alert" className="mt-6 font-semibold text-instead">
        The messages could not be read. If this is a new version, its migration may not have run.
      </p>
    );
  }
  if (messages.length === 0) return <p className="mt-6">Nobody has written yet.</p>;
  return (
    <ul className="mt-6 border-b border-line text-small">
      {messages.map(({ id, email, message, report, createdAt }) => (
        <li key={id} className="border-t border-line py-4">
          <p className="text-quiet [overflow-wrap:anywhere]">
            <a href={`mailto:${encodeURIComponent(email)}`} className="link font-semibold text-text">
              {email}
            </a>
            , {longDate(createdAt)}
            {report ? (
              <>
                , about{" "}
                <Link href={`/r/${report}`} prefetch={false} className="link">
                  this report
                </Link>
              </>
            ) : null}
          </p>
          <p className="mt-2 max-w-[44em] whitespace-pre-line [overflow-wrap:anywhere]">{message}</p>
        </li>
      ))}
    </ul>
  );
}

function Part({ title, note, children }: { title: string; note: ReactNode; children: ReactNode }) {
  return (
    <section className="mt-16 max-w-4xl lg:mt-20">
      <h2 className="text-lead font-bold">{title}</h2>
      <p className="mt-1 max-w-[40em] text-small text-quiet">{note}</p>
      {children}
    </section>
  );
}

/** A name, then three numbers: narrow enough for a phone without scrolling sideways. */
function Table({ head, rows, empty }: { head: string[]; rows: Row[]; empty?: string }) {
  if (rows.length === 0) return <p className="mt-6">{empty}</p>;
  return (
    <table className="mt-6 w-full table-fixed border-collapse text-small">
      <thead>
        <tr className="align-bottom">
          {head.map((label, index) => (
            <th
              key={label}
              scope="col"
              className={`pb-2 font-semibold ${index === 0 ? "w-[37%] text-left sm:w-[46%]" : "pl-3 text-right"}`}
            >
              {label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.id} className="border-t border-line align-top">
            <th scope="row" className="py-3 text-left font-semibold">
              {row.name}
              {row.detail ? (
                <span className="block font-normal text-quiet">{row.detail}</span>
              ) : null}
            </th>
            {row.cells.map((cell, index) => (
              <td key={head[index + 1]} className="py-3 pl-3 text-right tabular-nums">
                {cell}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const known = (value: number | null) => (value === null ? "Not known" : dollars(value));

const counted = (count: number, what: string) => `${count} ${what}${count === 1 ? "" : "s"}`;

function dollars(value: number, digits = 2): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
}
