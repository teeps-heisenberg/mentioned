"use client";

import { Fragment, useEffect, useId, useState } from "react";
import { flushSync } from "react-dom";
import { MODEL_LABEL, type AnswerView, type QuestionView } from "@/lib/report-view";
import { FullAnswer, ShortVerdict, type Reader } from "./answer";

type Filter = "all" | "missed" | "mentioned";

const isMentioned = ({ answers }: QuestionView) => answers.some(({ mentioned }) => mentioned);

/** Every question put to every assistant, with a way to see only those that left you out. */
export function Questions({
  questions,
  you,
  finished,
}: {
  questions: readonly QuestionView[];
  you: Reader;
  finished: boolean;
}) {
  const [filter, setFilter] = useState<Filter>("all");
  const mentioned = questions.filter(isMentioned).length;
  const choices: { id: Filter; label: string }[] = [
    { id: "all", label: `All ${questions.length}` },
    { id: "missed", label: `Nobody mentioned you (${questions.length - mentioned})` },
    { id: "mentioned", label: `Someone did (${mentioned})` },
  ];
  const canFilter = finished && mentioned > 0 && mentioned < questions.length;

  // A link to a question has to find it, also when the filter hides it. This runs before the jump.
  useEffect(() => {
    const show = (event: MouseEvent) => {
      const link = event.target instanceof Element && event.target.closest('a[href^="#question-"]');
      if (link) flushSync(() => setFilter("all"));
    };
    document.addEventListener("click", show, true);
    return () => document.removeEventListener("click", show, true);
  }, []);

  return (
    <section
      id="questions"
      className="page scroll-mt-12 py-14 lg:py-20"
      aria-labelledby="questions-title"
    >
      <h2 id="questions-title" className="text-title font-extrabold">
        What we asked them
      </h2>
      {canFilter ? (
        <div
          role="group"
          aria-label="Which questions to show"
          className="no-print mt-4 flex flex-wrap gap-x-8"
        >
          {choices.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              aria-pressed={filter === id}
              className={`min-h-11 ${filter === id ? "font-bold" : "link"}`}
              onClick={() => setFilter(id)}
            >
              {label}
            </button>
          ))}
        </div>
      ) : null}
      <div className="mt-8">
        {questions.map((question) => (
          <Question
            key={question.id}
            question={question}
            you={you}
            hidden={
              canFilter && filter !== "all" && isMentioned(question) !== (filter === "mentioned")
            }
          />
        ))}
      </div>
    </section>
  );
}

/**
 * The verdicts sit side by side, because the difference is what was paid for. Sixty answers in
 * full would bury it, so one opens on request, across the whole width where it can be read.
 */
function Question({
  question,
  you,
  hidden,
}: {
  question: QuestionView;
  you: Reader;
  hidden: boolean;
}) {
  const id = useId();
  const [open, setOpen] = useState<AnswerView["model"] | null>(null);
  return (
    <article
      id={`question-${question.position}`}
      hidden={hidden}
      className="scroll-mt-12 border-t border-line py-8 lg:py-10"
    >
      <h3 className="max-w-[34em] text-lead leading-snug font-bold">{question.text}</h3>
      <div className="mt-5 grid gap-x-12 gap-y-6 md:grid-cols-3">
        {question.answers.map((answer) => {
          const isOpen = open === answer.model;
          const name = MODEL_LABEL[answer.model];
          return (
            <Fragment key={answer.model}>
              <div className="min-w-0">
                <ShortVerdict answer={answer} />
                {answer.status === "ok" && answer.text ? (
                  <button
                    type="button"
                    className="no-print link min-h-11 text-small font-semibold"
                    aria-expanded={isOpen}
                    aria-controls={isOpen ? id : undefined}
                    onClick={() => setOpen(isOpen ? null : answer.model)}
                  >
                    {isOpen ? "Close the answer" : "Read the answer"}
                    <span className="sr-only"> from {name}</span>
                  </button>
                ) : null}
              </div>
              {isOpen && answer.text ? (
                <div id={id} className="min-w-0 md:order-last md:col-span-3">
                  <p className="mb-2 text-small text-quiet">What {name} said</p>
                  <FullAnswer answer={answer} text={answer.text} you={you} />
                </div>
              ) : null}
            </Fragment>
          );
        })}
      </div>
    </article>
  );
}
