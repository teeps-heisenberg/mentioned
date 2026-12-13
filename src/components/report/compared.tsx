import type { AnswerView, QuestionView } from "@/lib/report-view";
import { FullAnswer, Verdict, type Reader } from "./answer";

/**
 * One question put to every assistant. The verdicts sit side by side, because the difference is
 * what was paid for. Sixty answers in full would bury it, so each opens on request.
 */
export function Compared({ question, you }: { question: QuestionView; you: Reader }) {
  return (
    <article id={`question-${question.position}`} className="scroll-mt-6 border-t border-line py-8 lg:py-10">
      <h3 className="max-w-[40em] font-semibold">{question.text}</h3>
      <div className="mt-5 grid gap-x-12 gap-y-8 lg:grid-cols-3">
        {question.answers.map((answer) => (
          <Column key={answer.model} answer={answer} you={you} />
        ))}
      </div>
    </article>
  );
}

function Column({ answer, you }: { answer: AnswerView; you: Reader }) {
  return (
    <div className="min-w-0">
      <Verdict answer={answer} marked />
      {answer.status === "ok" && answer.text ? (
        <FullAnswer answer={answer} text={answer.text} you={you} />
      ) : null}
    </div>
  );
}
