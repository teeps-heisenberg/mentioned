import { CheckForm } from "@/components/check-form";
import { ExampleTranscript } from "@/components/example-transcript";
import { FullPreview } from "@/components/full-preview";
import { Landed } from "@/components/landed";
import { Instead, Unchecked, YouDrawn } from "@/components/marks";
import { NoWebsite } from "@/components/no-website";
import { Plans } from "@/components/plans";
import { SiteHeader } from "@/components/site-header";

export default function HomePage() {
  return (
    <>
      <Landed />
      <SiteHeader />
      <main>
        <section className="page pt-8 pb-14 lg:pt-10">
          <h1 className="text-display font-extrabold text-wrap">
            When buyers ask ChatGPT, does it{" "}
            <YouDrawn display text="mention you?" draw={{ on: "load", after: 250, for: 700 }} />
          </h1>
          <div className="mt-8 lg:mt-10">
            <CheckForm id="website" />
          </div>
          <p className="max-w-[40em] text-quiet">
            Five questions a real buyer would ask, answered in about a minute. Free, with no account.
          </p>
          <NoWebsite />
        </section>

        <div className="page pb-24 lg:pb-32">
          <ExampleTranscript />
        </div>

        <section className="bg-paper-sunk" aria-labelledby="marks-title">
          <div className="page reading py-24 lg:py-32">
            <h2 id="marks-title" className="sr-only">
              What the marks mean
            </h2>
            <p className="max-w-[26em] text-title font-semibold">
              You read the real questions and the real answers. Your name gets{" "}
              <YouDrawn text="the highlighter" draw={{ on: "read", from: 60, to: 30 }} />. The names given
              instead get <Instead draw={{ on: "read", from: 80, to: 36 }}>the red pen</Instead>. If
              an answer did not come back, we write{" "}
              <Unchecked>could not check</Unchecked> and leave it out of your count.
            </p>
          </div>
        </section>

        <FullPreview />

        <section id="pricing" className="page scroll-mt-4 pb-24 lg:pb-32" aria-labelledby="plans-title">
          <h2 id="plans-title" className="max-w-[18em] text-title font-extrabold">
            See where you stand for free. Pay when you want to fix it.
          </h2>
          <div className="mt-12">
            <Plans />
          </div>
          <div className="mt-12 max-w-[40em] space-y-4 text-quiet">
            <p>
              We ask through each assistant&apos;s official API, so an answer can differ from the one
              in the app, and from one day to the next. ChatGPT and Claude search the web before they
              answer. Gemini answers from what it already knows.
            </p>
            <p>
              Every report shows the date, the models and the number of questions. Nobody can sell
              you a place in the answers, and we do not try to.
            </p>
          </div>
        </section>

        <section className="field-you" aria-labelledby="close-title">
          <div className="page py-24 lg:py-32">
            <h2 id="close-title" className="text-display font-extrabold">
              Find out what ChatGPT says about you.
            </h2>
            <div className="mt-10">
              <CheckForm onYou />
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
