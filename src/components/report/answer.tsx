"use client";

import { useId, useMemo, useState, type ReactNode } from "react";
import { Instead, Unchecked, You, YouDrawn, type Draw } from "@/components/marks";
import { excerpt, markUp, type Block, type Part } from "@/lib/answer-text";
import { domainOf } from "@/lib/url";
import { listNames, ordinal } from "@/lib/words";
import { MODEL_LABEL, type AnswerView } from "@/lib/report-view";

/** The names and address to mark as the reader's own. */
export type Reader = { names: readonly string[]; domain: string | null };

/** One question with what the assistant said and, in the margin, what that means for you. */
export function Exchange({
  id,
  question,
  answer,
  you,
}: {
  id: string;
  question: string;
  answer: AnswerView;
  you: Reader;
}) {
  // Marks are drawn only on an answer that landed while the reader was watching.
  const [wasPending] = useState(answer.status === "pending");
  return (
    <article
      id={id}
      className="grid scroll-mt-4 gap-x-12 gap-y-4 border-t border-line py-8 lg:grid-cols-12 lg:py-10"
    >
      <div className="min-w-0 lg:col-span-8">
        <h3 className="font-semibold">{question}</h3>
        {answer.status === "ok" && answer.text ? (
          <Answer answer={answer} text={answer.text} you={you} drawn={wasPending} />
        ) : answer.status === "pending" ? (
          <Waiting />
        ) : null}
      </div>
      <div className="lg:col-span-4 lg:pt-10">
        <Verdict answer={answer} />
      </div>
    </article>
  );
}

function Answer({
  answer,
  text,
  you,
  drawn,
}: {
  answer: AnswerView;
  text: string;
  you: Reader;
  drawn: boolean;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const blocks = useMemo(
    () => markUp(text, you, answer.competitors),
    [text, you, answer.competitors],
  );
  const short = useMemo(() => excerpt(blocks), [blocks]);
  const isCut = short.before || short.after;

  return (
    <>
      <div id={id} className="mt-3 max-w-[38em] font-answer text-lead [overflow-wrap:anywhere]">
        {isCut && !open && short.before ? <p className="text-quiet">…</p> : null}
        <Blocks blocks={open ? blocks : short.blocks} drawn={drawn && !open} />
      </div>
      <div className="mt-3 flex flex-wrap gap-x-8">
        {isCut ? (
          <button
            type="button"
            className="link min-h-11 font-semibold"
            aria-expanded={open}
            aria-controls={id}
            onClick={() => setOpen(!open)}
          >
            {open ? "Show less" : "Read the whole answer"}
          </button>
        ) : null}
        {answer.sources.length > 0 ? <Sources sources={answer.sources} /> : null}
      </div>
    </>
  );
}

/** The whole answer and the pages behind it. */
export function FullAnswer({ answer, text, you }: { answer: AnswerView; text: string; you: Reader }) {
  const blocks = useMemo(
    () => markUp(text, you, answer.competitors),
    [text, you, answer.competitors],
  );
  return (
    <>
      <div className="max-w-[38em] font-answer text-lead [overflow-wrap:anywhere]">
        <Blocks blocks={blocks} drawn={false} />
      </div>
      {answer.sources.length > 0 ? <Sources sources={answer.sources} /> : null}
    </>
  );
}

/** An answer in the assistant's words, with the marks on it. */
export function Blocks({ blocks, drawn }: { blocks: readonly Block[]; drawn: boolean }) {
  let marks = 0;
  const nextDraw = (): Draw | undefined =>
    drawn ? { on: "load", after: 200 + marks++ * 220, for: 380 } : undefined;

  const groups: Block[][] = [];
  for (const block of blocks) {
    const last = groups.at(-1);
    if (block.kind === "item" && last?.[0]?.kind === "item") last.push(block);
    else groups.push([block]);
  }

  return groups.map((group, index) => {
    const key = `${index}`;
    const words = (block: Block) =>
      block.parts.map((part, at) => <Words key={at} part={part} draw={part.mark && nextDraw()} />);
    const [first] = group;
    if (!first) return null;
    if (first.kind === "item") {
      return (
        <ul key={key} className="my-3 list-disc pl-[1.1em] marker:text-quiet">
          {group.map((block, at) => (
            <li key={at} className="my-1 pl-1">
              {words(block)}
            </li>
          ))}
        </ul>
      );
    }
    return (
      <p key={key} className={`my-3 first:mt-0 ${first.kind === "heading" ? "font-semibold" : ""}`}>
        {words(first)}
      </p>
    );
  });
}

function Words({ part, draw }: { part: Part; draw?: Draw }) {
  const { text, mark, href } = part;
  let words: ReactNode = text;
  if (mark === "you") words = draw ? <YouDrawn text={text} draw={draw} /> : <You>{text}</You>;
  if (mark === "instead") words = <Instead draw={draw}>{text}</Instead>;
  return href ? <OutsideLink href={href}>{words}</OutsideLink> : words;
}

export function OutsideLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer nofollow" className="link">
      {children}
    </a>
  );
}

function Sources({ sources }: { sources: AnswerView["sources"] }) {
  return (
    <details className="group open:w-full">
      <summary className="link flex min-h-11 w-fit cursor-pointer list-none items-center font-semibold [&::-webkit-details-marker]:hidden">
        {sources.length === 1 ? "The page it found" : `The ${sources.length} pages it found`}
      </summary>
      <ul className="pb-2">
        {sources.map(({ url, title }) => (
          <li key={url} className="py-1.5 [overflow-wrap:anywhere]">
            <OutsideLink href={url}>{title || domainOf(url)}</OutsideLink>
            {title ? <span className="text-quiet"> on {domainOf(url)}</span> : null}
          </li>
        ))}
      </ul>
    </details>
  );
}

/** Ruled lines where the answer will be written. Holds its place, so little moves when it lands. */
function Waiting() {
  return (
    <div aria-hidden="true" className="waiting mt-3 max-w-[38em]">
      <div />
      <div />
      <div />
    </div>
  );
}

export function Verdict({ answer }: { answer: AnswerView }) {
  const label = MODEL_LABEL[answer.model];
  if (answer.status === "pending") {
    return <p className="text-lead font-bold text-quiet">Asking {label}</p>;
  }
  if (answer.status === "error") {
    return (
      <>
        <p className="text-lead font-bold">
          <Unchecked>Could not check</Unchecked>
        </p>
        <p className="text-quiet">{label} did not answer this one. It is left out of your count.</p>
      </>
    );
  }
  if (!answer.mentioned) {
    return (
      <>
        <p className="text-lead font-bold">{label} did not mention you.</p>
        <p className="text-quiet">{whoElse(answer)}</p>
      </>
    );
  }
  return (
    <>
      <p className="text-lead font-bold">
        {label} mentioned you{place(answer)}.
      </p>
      <p className="text-quiet">{whoElse(answer)}</p>
    </>
  );
}

/**
 * The same verdict where sixty are read at a glance: the good news is highlighted and the rest is
 * plain, so a reader finds their own name without reading every line.
 */
export function ShortVerdict({ answer }: { answer: AnswerView }) {
  return (
    <>
      <p className="font-semibold">{MODEL_LABEL[answer.model]}</p>
      <p className="mt-1">
        {answer.status === "pending" ? (
          <span className="text-quiet">Asking</span>
        ) : answer.status === "error" ? (
          <Unchecked>Could not check</Unchecked>
        ) : answer.mentioned ? (
          <span className="font-semibold">
            <You>Mentioned you{place(answer)}</You>
          </span>
        ) : (
          "Did not mention you"
        )}
      </p>
      {answer.status === "ok" ? (
        <p className="mt-1 text-small text-quiet">{whoElse(answer)}</p>
      ) : null}
    </>
  );
}

function namedBefore({ competitors, position }: AnswerView) {
  return competitors.slice(0, (position ?? 1) - 1);
}

/** " third" among the names in an answer, or nothing when it named nobody else. */
function place(answer: AnswerView): string {
  if (answer.competitors.length === 0) return "";
  return namedBefore(answer).length === 0 ? " first" : ` ${ordinal(answer.position ?? 1)}`;
}

function whoElse(answer: AnswerView): string {
  const { mentioned, competitors } = answer;
  if (competitors.length === 0) {
    return mentioned ? "It named nobody else." : "It did not name any business.";
  }
  if (!mentioned) return `It named ${listNames(competitors, 3)} instead.`;
  const before = namedBefore(answer);
  return before.length > 0
    ? `It named ${listNames(before, 3)} before you.`
    : `It named ${listNames(competitors, 3)} after you.`;
}
