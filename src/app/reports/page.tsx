import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { CheckLink } from "@/components/check-link";
import { DocumentPage } from "@/components/document-page";
import { You } from "@/components/marks";
import { longDate } from "@/lib/words";
import { getOwnReports, type OwnReport } from "@/server/own-reports";
import { appServices } from "@/server/services";

export const metadata: Metadata = { title: "Your reports", robots: { index: false } };

/** What an account page would show. The browser is the account. */
export default async function ReportsPage() {
  // Asked first, so that a build sees a page for one visitor and does not try to make it.
  const cookie = (await headers()).get("cookie");
  const { call, hashSecret } = await appServices();
  const reports = await getOwnReports(call, cookie, hashSecret);
  return (
    <DocumentPage
      title="Your reports"
      intro={
        <>
          <p>
            Everything you checked or bought in this browser. There is no account, so another
            browser has its own list.
          </p>
          <p className="mt-4">
            To open a paid report somewhere else, use the private link you find on it. Lost it?{" "}
            <Link href="/contact" className="link font-semibold">
              Write to us
            </Link>
            .
          </p>
        </>
      }
    >
      {reports.length > 0 ? (
        <ul className="border-b border-line">
          {reports.map((report) => (
            <Row key={report.publicId} report={report} />
          ))}
        </ul>
      ) : (
        <div>
          <p className="text-lead font-bold">Nothing here yet.</p>
          <p className="mt-2 max-w-[32em]">
            Check a website and the report stays on this page for you to come back to.
          </p>
        </div>
      )}
      <CheckLink className="button mt-10">
        {reports.length > 0 ? "Check another website" : "Check my website"}
      </CheckLink>
    </DocumentPage>
  );
}

function Row({ report }: { report: OwnReport }) {
  const kind = report.tracker ? "Tracker" : report.report ? "Full report" : "Free check";
  return (
    <li className="border-t border-line">
      <Link
        href={`/r/${report.publicId}`}
        className="group grid gap-x-8 gap-y-1 py-6 sm:grid-cols-[1fr_auto] sm:items-baseline"
      >
        <span className="text-lead leading-snug font-bold [overflow-wrap:anywhere] group-hover:underline">
          {report.name}
        </span>
        <span className="font-semibold sm:text-right">
          <Result report={report} />
        </span>
        <span className="text-small text-quiet">
          {kind}, started {longDate(report.createdAt)}
        </span>
      </Link>
    </li>
  );
}

function Result({ report: { status, mentioned, answered } }: { report: OwnReport }) {
  if (status === "failed") return "Did not finish";
  if (status !== "done") return "Being made now";
  if (mentioned === null || !answered) return "Finished";
  const count = `${mentioned} of ${answered} answers`;
  return mentioned > 0 ? <You>{count}</You> : count;
}
