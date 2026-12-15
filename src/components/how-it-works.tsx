import type { ReactNode } from "react";
import { sampleName, sampleReport } from "@/server/sample";
import { Instead, Unchecked, YouDrawn } from "./marks";

const QUESTIONS_SHOWN = 5;

function Step({
  title,
  children,
  picture,
}: {
  title: string;
  children: ReactNode;
  picture: ReactNode;
}) {
  return (
    <li className="reading relative grid gap-x-12 gap-y-8 pb-20 pl-8 last:pb-0 sm:pl-12 lg:grid-cols-12 lg:pb-28">
      <div className="lg:col-span-5">
        <span
          aria-hidden="true"
          className="absolute top-[0.55em] left-[-5px] size-[13px] rounded-full bg-text text-lead"
        />
        <h3 className="text-lead leading-snug font-bold">{title}</h3>
        <p className="mt-3 max-w-[32em]">{children}</p>
      </div>
      <div className="min-w-0 lg:col-span-7">{picture}</div>
    </li>
  );
}

/** Three steps in the order they happen, each with what the real check had at that moment. */
export function HowItWorks() {
  const { profile, domain, questions } = sampleReport;
  return (
    <section id="how" className="edges bg-paper-sunk" aria-labelledby="how-title">
      <div className="page py-24 lg:py-32">
        <h2 id="how-title" className="max-w-[16em] text-title font-extrabold">
          You give us an address. A minute later you have your answer.
        </h2>
        <div className="relative mt-14 lg:mt-20">
          <div aria-hidden="true" className="pen-line absolute top-3 bottom-0 left-0" />
          <ol>
            <Step
              title="We read your home page"
              picture={
                <div>
                  <p className="border-b-[3px] border-text pb-3 text-title font-semibold [overflow-wrap:anywhere]">
                    <YouDrawn text={domain ?? sampleName} draw={{ on: "read", from: 40, to: 34 }} />
                  </p>
                  <p className="mt-4 text-lead">
                    {profile?.name} is {profile?.what} for {profile?.who}.
                  </p>
                </div>
              }
            >
              That tells us what you sell and who buys it. If we get it wrong, you put it right in a
              sentence. No website yet? Describe the business instead.
            </Step>
            <Step
              title="We ask what your buyers would ask"
              picture={
                <ul>
                  {questions.slice(0, QUESTIONS_SHOWN).map(({ id, text }) => (
                    <li key={id} className="border-t border-line py-3.5 font-semibold last:border-b">
                      {text}
                    </li>
                  ))}
                </ul>
              }
            >
              None of the questions has your name in it. A buyer who already knows you does not need
              to ask, so a question that names you would prove nothing.
            </Step>
            <Step
              title="We mark up every answer"
              picture={
                <p className="text-title font-semibold">
                  Your name gets{" "}
                  <YouDrawn text="the highlighter" draw={{ on: "read", from: 50, to: 34 }} />. Names
                  given instead get{" "}
                  <Instead draw={{ on: "read", from: 70, to: 42 }}>the red pen</Instead>. An answer
                  that never came back says <Unchecked>could not check</Unchecked>.
                </p>
              }
            >
              You read the answers word for word, with the pages the assistant found. An answer we
              could not get is left out of your count, and the report says so.
            </Step>
          </ol>
        </div>
      </div>
    </section>
  );
}
