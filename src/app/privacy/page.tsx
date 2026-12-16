import type { Metadata } from "next";
import Link from "next/link";
import { Clause, DocumentPage } from "@/components/document-page";

export const metadata: Metadata = {
  title: "Privacy",
  description: "What Mentioned keeps, who it passes on to, and how to have it deleted.",
};

const contact = (
  <Link href="/contact" className="link font-semibold">
    write to us
  </Link>
);

export default function PrivacyPage() {
  return (
    <DocumentPage
      title="Privacy"
      intro={
        <p>
          We keep what a report needs and nothing about you that it does not. There is no account,
          no advertising and no tracking cookie. Last changed on 15 December 2026.
        </p>
      }
    >
      <Clause title="What we keep">
        <p>
          The website address or the description you typed, what we worked out about the business,
          the questions, the answers and the counts.
        </p>
        <p>
          A scrambled form of your network address, never the address itself, so one person cannot
          use up every free check.
        </p>
        <p>If you pay: what you bought, when, and the email address you gave at checkout.</p>
        <p>If you write to us: your email address and your message.</p>
      </Clause>
      <Clause title="Cookies">
        <p>
          One cookie recognises your browser, so your reports stay yours. If you open a private
          link, a second one remembers that for that report. Both last a year, and neither follows
          you to other sites. Your browser also notes that you saved a private link, so we stop
          reminding you.
        </p>
        <p>
          Delete them and your browser can no longer open what you paid for. The private link still
          can.
        </p>
      </Clause>
      <Clause title="Who else handles it">
        <p>
          OpenAI reads the home page or your description, and writes the questions and the list of
          fixes. OpenAI, Anthropic and Google answer the questions. The questions do not name you or
          your business.
        </p>
        <p>
          Supabase stores the data, Vercel runs the site and Stripe takes the payment. We never see
          your card number.
        </p>
        <p>
          PostHog counts steps such as &quot;a report was finished&quot;, with the kind of device
          and browser. It is never told the website, the report or your name.
        </p>
        <p>We do not sell any of this.</p>
      </Clause>
      <Clause title="Who can open a report">
        <p>
          Anyone who has the link can read the free part. The link cannot be guessed, and we ask
          search engines not to list it. The paid part opens only in the browser that paid, or with
          the private link.
        </p>
      </Clause>
      <Clause title="How to have it deleted">
        <p>
          Reports and messages stay until you ask us to delete them. To do that, {contact} with the
          address of the report. We keep the record of a payment, because we have to be able to
          account for it.
        </p>
      </Clause>
    </DocumentPage>
  );
}
