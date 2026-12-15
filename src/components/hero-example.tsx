"use client";

import { useEffect, useState, type CSSProperties } from "react";
import type { HeroAnswer } from "@/server/sample";
import { Blocks } from "./report/answer";

/** The answers shown by themselves, chosen to include both kinds. All 20 can be opened. */
const TOUR = [5, 10, 15, 9, 19];
const FIRST_MS = 6_500;
const EACH_MS = 5_500;

/**
 * The product at work, from a real report. It turns through five answers once and then stops.
 * Pressing a mark opens that answer and ends the tour.
 */
export function HeroExample({
  answers,
  subject,
  what,
  date,
}: {
  answers: readonly HeroAnswer[];
  subject: string;
  what: string;
  date: string;
}) {
  const [shown, setShown] = useState(TOUR[0]);
  const [playing, setPlaying] = useState(false);
  const [touched, setTouched] = useState(false);
  const mentioned = answers.filter((answer) => answer.mentioned).length;
  const stop = TOUR.indexOf(shown ?? 0);

  useEffect(() => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (still || touched) return;
    const start = setTimeout(() => setPlaying(true));
    return () => clearTimeout(start);
  }, [touched]);

  useEffect(() => {
    if (!playing) return;
    const next = setTimeout(
      () => {
        if (stop === TOUR.length - 1) setPlaying(false);
        else setShown(TOUR[stop + 1]);
      },
      stop === 0 ? FIRST_MS : EACH_MS,
    );
    return () => clearTimeout(next);
  }, [playing, stop]);

  function open(position: number) {
    setTouched(true);
    setPlaying(false);
    setShown(position);
  }

  return (
    <section aria-labelledby="example-title" className="sheet flex flex-col py-10 lg:pl-12">
      <h2 id="example-title" className="text-small text-quiet">
        A real check of <strong className="font-semibold text-text">{subject}</strong>, {what}, on{" "}
        {date}
      </h2>

      {/* All of them take up room, so the page keeps its height when the next one comes. */}
      <div className="mt-6 grid flex-1">
        {answers.map(({ position, question, blocks, verdict, detail }) => {
          const isShown = position === shown;
          return (
            <article
              key={position}
              className={`col-start-1 row-start-1 ${isShown ? "turned" : "invisible"}`}
              aria-hidden={!isShown}
            >
              <h3 className="text-lead leading-snug font-bold">{question}</h3>
              <div className="mt-4 font-answer text-lead">
                {/* Made again each time, so the pens draw on it again. */}
                <Blocks key={`${isShown}`} blocks={blocks} drawn={isShown} />
              </div>
              <p className="mt-5 font-bold">{verdict}</p>
              <p className="text-quiet">{detail}</p>
            </article>
          );
        })}
      </div>

      <div className="mt-8 border-t border-line pt-6">
        <div className="flex items-baseline justify-between gap-6">
          <p className="font-semibold">
            Mentioned in {mentioned} of {answers.length} ChatGPT answers
          </p>
          <button
            type="button"
            className="link -my-2 min-h-11 shrink-0 text-small font-semibold"
            onClick={() => {
              setTouched(true);
              if (!playing && (stop === -1 || stop === TOUR.length - 1)) setShown(TOUR[0]);
              setPlaying(!playing);
            }}
          >
            {playing ? "Pause" : "Play"}
          </button>
        </div>
        <div
          role="group"
          aria-label="Answers of this check"
          className="map-drawn mt-4 grid auto-cols-fr grid-flow-col gap-1.5"
        >
          {answers.map(({ position, question, mentioned: isYou }) => (
            <button
              key={position}
              type="button"
              aria-pressed={position === shown}
              aria-label={`${question} ${isYou ? "Mentioned" : "Not mentioned"}`}
              title={question}
              className={`cell h-7 ${isYou ? "cell-you" : "cell-instead"}`}
              style={{ "--at": position } as CSSProperties}
              onClick={() => open(position)}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
