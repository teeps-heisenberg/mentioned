import Link from "next/link";
import { mapRows } from "@/lib/answer-map";
import { MODEL_LABEL } from "@/lib/report-view";
import { numberWord } from "@/lib/words";
import { sampleName, sampleReport } from "@/server/sample";
import { AnswerMap } from "./answer-map";

const FIXES_SHOWN = 3;

/** What paying adds, from the same real report, with a way to read all of it before buying. */
export function FullPreview() {
  const { questions, score, fixes } = sampleReport;
  const leftOut = score ? score.answeredCount - score.mentionedCount : 0;
  const rows = mapRows(questions, ["chatgpt", "claude", "gemini"], questions.length).map(
    ({ model, cells, mentioned, answered }) => ({
      name: MODEL_LABEL[model],
      cells: cells.map(({ state }) => ({ state })),
      count: `${mentioned} of ${answered}`,
    }),
  );
  return (
    <section className="page py-24 lg:py-32" aria-labelledby="full-preview-title">
      <div className="grid gap-x-12 gap-y-6 lg:grid-cols-12 lg:items-end">
        <h2 id="full-preview-title" className="text-title font-extrabold lg:col-span-7">
          The full report asks all three, then says what to fix first.
        </h2>
        <p className="max-w-[36em] lg:col-span-5">
          The same {questions.length} questions to ChatGPT, Claude and Gemini. Each mark is one
          answer about {sampleName}. The three do not agree, so being in one is not being in all.
        </p>
      </div>
      <div className="mt-10 lg:mt-14">
        <AnswerMap rows={rows} who={sampleName} drawn />
      </div>
      <div className="mt-12 grid gap-x-12 border-t border-line lg:mt-16 lg:grid-cols-12">
        <h3 className="pt-6 text-lead leading-snug font-bold lg:col-span-4">
          The first three of the {numberWord(fixes?.length ?? 0)} fixes it got
        </h3>
        <ol className="lg:col-span-8">
          {fixes?.slice(0, FIXES_SHOWN).map(({ title, answers }) => (
            <li
              key={title}
              className="grid gap-x-12 gap-y-1 border-b border-line py-6 sm:grid-cols-[1fr_auto]"
            >
              <span className="text-lead leading-snug font-semibold">{title}</span>
              <span className="text-small text-quiet sm:pt-1.5">
                About {answers} of the {leftOut} answers that left it out
              </span>
            </li>
          ))}
        </ol>
      </div>
      <Link href="/example" className="button mt-10">
        Read this whole report
      </Link>
    </section>
  );
}
