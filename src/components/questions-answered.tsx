import Link from "next/link";
import type { ReactNode } from "react";
import { PRICE } from "@/lib/products";

const LINK = "link font-semibold";

/** What a careful buyer asks before paying. Every answer is how the product behaves today. */
const FAQ: { question: string; answer: ReactNode }[] = [
  {
    question: "Will I see the same answer in the ChatGPT app?",
    answer:
      "Not word for word. We ask through each assistant's official API, and the answers change from day to day, in the app too. That is why we count over many questions and put the date and the model on every report.",
  },
  {
    question: "Do all three assistants search the web?",
    answer:
      "ChatGPT and Claude can search before they answer, and the report lists the pages they found. Gemini answers from what it already knows. Google does not allow a searched answer to be checked and shown to you by us.",
  },
  {
    question: `What do I get for ${PRICE.report}?`,
    answer: (
      <>
        Twenty questions to ChatGPT, Claude and Gemini, every answer in full, who they named and how
        often, and a list of what to fix first with the answers behind each point. You pay once.{" "}
        <Link href="/example" className={LINK}>
          Read an example
        </Link>{" "}
        before you decide.
      </>
    ),
  },
  {
    question: "Can you get me recommended?",
    answer:
      "No, and nobody can sell you a place in the answers. We show you where you are missing and what would give an assistant a reason to name you. The work is yours, and the tracker shows whether your count moves.",
  },
  {
    question: "How do I find my report again without an account?",
    answer: (
      <>
        <Link href="/reports" className={LINK}>
          Your reports
        </Link>{" "}
        lists everything you started or bought in this browser. A paid report also has a private
        link. Keep it, and it opens the report on any device.
      </>
    ),
  },
  {
    question: "Who else can see my report?",
    answer:
      "The free part opens for anyone who has its link, so you can share it. The link cannot be guessed and we ask search engines not to list it. What you paid for opens only in your browser or with your private link.",
  },
  {
    question: "Can I cancel the tracker?",
    answer:
      "Yes, yourself, from your report. It runs to the end of the month you paid for. If you bought the full report on its own, that stays yours.",
  },
  {
    question: "What if something goes wrong with a report I paid for?",
    answer: (
      <>
        If an assistant did not answer, you can ask again from the report at no cost. If the report
        still did not finish, or it asks about the wrong kind of business,{" "}
        <Link href="/contact" className={LINK}>
          write to us
        </Link>{" "}
        within 14 days of paying and we refund it.
      </>
    ),
  },
  {
    question: "Will my card be charged?",
    answer:
      "Not at the moment. Payments run in Stripe's test mode, so no real card works and no money moves. Pay with card number 4242 4242 4242 4242, any later date and any three digits, and you get the real report.",
  },
];

export function QuestionsAnswered() {
  return (
    <section
      id="questions"
      className="page grid scroll-mt-4 gap-x-12 gap-y-10 pb-24 lg:grid-cols-12 lg:pb-32"
      aria-labelledby="faq-title"
    >
      <div className="lg:col-span-4">
        <h2 id="faq-title" className="text-title font-extrabold">
          Before you ask
        </h2>
        <p className="mt-5 max-w-[26em]">
          Something else?{" "}
          <Link href="/contact" className={LINK}>
            Write to us
          </Link>{" "}
          and we answer by email.
        </p>
      </div>
      <div className="border-b border-line lg:col-span-8">
        {FAQ.map(({ question, answer }, index) => (
          <details key={question} className="faq border-t border-line" open={index === 0}>
            <summary className="flex cursor-pointer list-none items-baseline justify-between gap-6 py-5 text-lead leading-snug font-bold [&::-webkit-details-marker]:hidden">
              {question}
              <svg
                aria-hidden="true"
                viewBox="0 0 16 16"
                className="faq-sign size-4 shrink-0"
                stroke="currentColor"
                strokeWidth="2.5"
              >
                <path d="M0 8H16" />
                <path d="M8 0V16" />
              </svg>
            </summary>
            <p className="max-w-[42em] pb-7">{answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
