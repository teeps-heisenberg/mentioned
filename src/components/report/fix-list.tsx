import { fixesAsText } from "@/lib/fix-text";
import { listPageOn } from "@/lib/list-pages";
import type { Fix, QuestionView } from "@/lib/report-view";
import { OutsideLink } from "./answer";
import { CopyButton } from "./copy-button";

const MOST_QUESTIONS = 3;

/** What to do, with the reasons in the margin. Each reason leads to the answers it came from. */
export function FixList({
  name,
  fixes,
  questions,
  leftOut,
}: {
  name: string;
  fixes: readonly Fix[];
  questions: readonly QuestionView[];
  /** How many answers did not mention the reader. */
  leftOut: number;
}) {
  if (fixes.length === 0) {
    return (
      <p className="mt-6 max-w-[40em]">
        Every answer we could check mentioned you, so there is nothing to fix today.
      </p>
    );
  }
  return (
    <>
      <p className="mt-6 max-w-[40em]">
        {leftOut === 1 ? "One answer" : `${leftOut} answers`} left you out. The fix that touches the
        most of them comes first.
      </p>
      <CopyButton
        text={() => fixesAsText(name, fixes, questions)}
        label="Copy this list"
        copied="Copied. Paste it to whoever looks after your website."
      />
      <ol className="mt-8">
        {fixes.map((fix) => (
          <li
            key={fix.title}
            className="grid gap-x-12 gap-y-4 border-t border-line py-8 lg:grid-cols-12 lg:py-10"
          >
            <div className="min-w-0 lg:col-span-8">
              <h3 className="max-w-[26em] text-lead font-bold [overflow-wrap:anywhere]">{fix.title}</h3>
              <p className="mt-2 max-w-[40em] [overflow-wrap:anywhere]">{fix.how}</p>
            </div>
            <Reasons fix={fix} questions={questions} leftOut={leftOut} />
          </li>
        ))}
      </ol>
    </>
  );
}

function Reasons({
  fix,
  questions,
  leftOut,
}: {
  fix: Fix;
  questions: readonly QuestionView[];
  leftOut: number;
}) {
  const asked = questions.filter(({ position }) => fix.questions.includes(position));
  const hidden = asked.length - MOST_QUESTIONS;
  return (
    <div className="min-w-0 text-small lg:col-span-4 lg:pt-2">
      <p className="font-semibold">
        About {fix.answers} of the {leftOut === 1 ? "1 answer" : `${leftOut} answers`} that left you
        out
      </p>
      <ul className="mt-1 [overflow-wrap:anywhere]">
        {asked.slice(0, MOST_QUESTIONS).map(({ position, text }) => (
          <li key={position} className="py-1.5">
            <a className="link" href={`#question-${position}`}>
              {text}
            </a>
          </li>
        ))}
        {hidden > 0 ? (
          <li className="py-1.5 text-quiet">
            and {hidden} more {hidden === 1 ? "question" : "questions"}
          </li>
        ) : null}
        {fix.sources.map((site) => {
          const list = listPageOn(site, questions);
          return (
            <li key={site} className="py-1.5">
              <OutsideLink href={list ?? `https://${site}`}>
                {list ? `The list on ${site}` : site}
              </OutsideLink>
              <span className="text-quiet">
                {list ? ", a page their searches found" : ", a site their searches found"}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
