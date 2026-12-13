import type { ReactNode } from "react";
import { Instead, YouDrawn, type Draw } from "./marks";

/** When the first answer's marks start, once the headline stroke has landed. */
const FIRST_MARK = 900;
const later = (step: number): Draw => ({ on: "load", after: FIRST_MARK + step * 260, for: 380 });
const reading = (step: number): Draw => ({ on: "read", from: 40 + step * 20, to: 28 + step * 6 });

function Exchange({
  question,
  verdict,
  detail,
  children,
}: {
  question: string;
  verdict: ReactNode;
  detail: string;
  children: ReactNode;
}) {
  return (
    <article className="reading grid gap-x-12 gap-y-4 border-t border-line py-8 lg:grid-cols-12 lg:py-10">
      <div className="lg:col-span-8">
        <h3 className="font-semibold">{question}</h3>
        <p className="mt-3 max-w-[38em] font-answer text-lead">{children}</p>
      </div>
      <div className="lg:col-span-4 lg:pt-10">
        <p className="text-lead font-bold">{verdict}</p>
        <p className="text-quiet">{detail}</p>
      </div>
    </article>
  );
}

/** A short example of a marked-up report. The businesses are invented and the copy says so. */
export function ExampleTranscript() {
  return (
    <section aria-labelledby="example-title">
      <h2 id="example-title" className="pb-5 text-quiet">
        An example with invented businesses. Here, you are{" "}
        <strong className="font-semibold text-text">Tidemark</strong>, a class booking app.
      </h2>

      <Exchange
        question="What is the best class booking app for a small yoga studio?"
        verdict="ChatGPT did not mention you."
        detail="It named three others instead."
      >
        For a small studio, <Instead draw={later(0)}>Matday</Instead> is the one most owners settle
        on, because class packs and waitlists work without much setup.{" "}
        <Instead draw={later(1)}>Fernbook</Instead> costs less if you teach alone, and{" "}
        <Instead draw={later(2)}>Slotwise</Instead> is worth a look if you also rent out rooms.
      </Exchange>

      <Exchange
        question="Which booking app is easiest for students to use on a phone?"
        verdict="ChatGPT mentioned you first."
        detail="One other business was named after you."
      >
        Students tend to find <YouDrawn text="Tidemark" draw={reading(0)} /> the easiest, since they can book
        from a link without making an account. <Instead draw={reading(1)}>Matday</Instead> has a good
        app too, but they have to install it before they can see the timetable.
      </Exchange>

      <p className="border-t border-line pt-8 text-title font-extrabold">
        Mentioned in 1 of 2 answers.
      </p>
    </section>
  );
}
