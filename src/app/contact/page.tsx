import type { Metadata } from "next";
import Link from "next/link";
import { DocumentPage } from "@/components/document-page";
import { ContactForm } from "@/components/contact-form";

export const metadata: Metadata = {
  title: "Contact",
  description: "Ask about a report, a payment or anything else.",
};

type Props = { searchParams: Promise<{ report?: string | string[] }> };

export default async function ContactPage({ searchParams }: Props) {
  const { report } = await searchParams;
  return (
    <DocumentPage
      title="Write to us"
      intro={
        <>
          <p>
            About a report, a payment, or an idea for what Mentioned should do next. A person reads
            it and answers by email.
          </p>
          <p className="mt-4">
            Looking for a report you made?{" "}
            <Link href="/reports" className="link font-semibold">
              Your reports
            </Link>{" "}
            lists them. Other questions may be{" "}
            <Link href="/#questions" className="link font-semibold">
              answered already
            </Link>
            .
          </p>
        </>
      }
    >
      <ContactForm
        report={typeof report === "string" && /^[\w-]{16}$/.test(report) ? report : null}
      />
    </DocumentPage>
  );
}
