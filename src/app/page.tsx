import { CheckForm } from "@/components/check-form";
import { WEBSITE_FIELD } from "@/components/check-link";
import { FullPreview } from "@/components/full-preview";
import { HeroExample } from "@/components/hero-example";
import { HowItWorks } from "@/components/how-it-works";
import { Landed } from "@/components/landed";
import { YouDrawn } from "@/components/marks";
import { NameWall } from "@/components/name-wall";
import { NoWebsite } from "@/components/no-website";
import { Plans } from "@/components/plans";
import { QuestionsAnswered } from "@/components/questions-answered";
import { SiteHeader } from "@/components/site-header";
import { longDate } from "@/lib/words";
import { heroAnswers, sampleName, sampleReport } from "@/server/sample";

export default function HomePage() {
  return (
    <>
      <Landed />
      <SiteHeader />
      <main>
        <section className="edges">
          <div className="page grid lg:grid-cols-[7fr_6fr] lg:gap-x-14">
            <div className="flex min-w-0 flex-col justify-center pt-10 pb-12 lg:py-16">
              <h1 className="text-display font-extrabold text-wrap">
                When buyers ask ChatGPT, does it{" "}
                <YouDrawn display text="mention you?" draw={{ on: "load", after: 250, for: 700 }} />
              </h1>
              <div className="mt-10 lg:mt-14">
                <CheckForm id={WEBSITE_FIELD} />
              </div>
              <p className="max-w-[36em] text-quiet">
                Five questions a real buyer would ask, answered in about a minute. Free, with no
                account.
              </p>
              <div>
                <NoWebsite />
              </div>
            </div>
            <HeroExample
              answers={heroAnswers}
              subject={sampleName}
              what={sampleReport.profile?.what ?? ""}
              date={longDate(sampleReport.startedAt)}
            />
          </div>
        </section>

        <NameWall />
        <HowItWorks />
        <FullPreview />

        <section
          id="pricing"
          className="page scroll-mt-4 pb-24 lg:pb-32"
          aria-labelledby="plans-title"
        >
          <h2 id="plans-title" className="max-w-[18em] text-title font-extrabold">
            See where you stand for free. Pay when you want to fix it.
          </h2>
          <div className="mt-10 lg:mt-12">
            <Plans />
          </div>
        </section>

        <QuestionsAnswered />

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
