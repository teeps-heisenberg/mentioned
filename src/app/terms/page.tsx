import type { Metadata } from "next";
import Link from "next/link";
import { Clause, DocumentPage } from "@/components/document-page";
import { PRICE } from "@/lib/products";

export const metadata: Metadata = {
  title: "Terms and refunds",
  description: "What you buy from Mentioned, how to cancel, and when you get your money back.",
};

const contact = (
  <Link href="/contact" className="link font-semibold">
    write to us
  </Link>
);

export default function TermsPage() {
  return (
    <DocumentPage
      title="Terms and refunds"
      intro={
        <p>
          What you can expect from us, and what we expect from you, in plain words. Last changed on
          15 December 2026.
        </p>
      }
    >
      <Clause title="Payments are in test mode">
        <p>
          For now no real card is charged and no money moves. The prices and the rules below are
          what will apply when that changes, and this page will say so.
        </p>
      </Clause>
      <Clause title="What you buy">
        <p>
          The full report costs {PRICE.report} once. We put 20 questions to ChatGPT, Claude and
          Gemini, show you the answers and write what to fix first.
        </p>
        <p>
          The tracker costs {PRICE.tracker} a month and renews by itself. We make the full report
          again every week and show how your count changes.
        </p>
      </Clause>
      <Clause title="How to cancel">
        <p>
          Open your report, press &quot;Change your card or cancel&quot; and end it there. You keep
          the tracker until the end of the month you paid for, and you are not charged again.
        </p>
      </Clause>
      <Clause title="When you get your money back">
        <p>
          If a report you paid for did not finish, or asks about the wrong kind of business, {contact}{" "}
          within 14 days of paying and we refund it. The paid part of the report then closes. An answer
          you do not like is not a fault in the report.
        </p>
      </Clause>
      <Clause title="What we do not promise">
        <p>
          The answers come from other companies&apos; assistants. They can be wrong, and they change
          from day to day. We show what was said on one day. We do not promise that an assistant
          will name you, whatever you fix.
        </p>
        <p>Check a fact in an answer before you act on it or repeat it.</p>
      </Clause>
      <Clause title="Fair use">
        <p>
          Check your own business, or one you work for or have a fair interest in. Do not use a
          report to mislead people about somebody else, and do not send us automated traffic. We can
          close a report that is used that way.
        </p>
      </Clause>
    </DocumentPage>
  );
}
