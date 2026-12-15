"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import type { CellState } from "@/lib/answer-map";

export type Cell = { state: CellState; question?: string; href?: string };
export type MapRow = { name: string; cells: readonly Cell[]; count: ReactNode };

const LOOK: Record<CellState, string> = {
  you: "cell-you",
  instead: "cell-instead",
  none: "",
  unchecked: "cell-unchecked",
  pending: "cell-pending",
  unasked: "cell-unasked",
};

/**
 * One pen mark for every answer, one row for every assistant. It fills in while answers arrive and
 * leads to each of them afterwards. The marks are left out for screen readers and the keyboard:
 * each row says its count in words, and the questions follow with headings of their own. With
 * `drawn` the marks are drawn as the reader scrolls to them. `who` is the business it is about.
 */
export function AnswerMap({
  rows,
  drawn = false,
  who = "you",
}: {
  rows: readonly MapRow[];
  drawn?: boolean;
  who?: string;
}) {
  const [pointed, setPointed] = useState<string | null>(null);
  const has = (state: CellState) =>
    rows.some(({ cells }) => cells.some((cell) => cell.state === state));
  return (
    <div className={drawn ? "map-read" : ""}>
      <dl className="grid grid-flow-row-dense grid-cols-[1fr_auto] items-end gap-x-6 sm:grid-cols-[auto_1fr_auto]">
        {rows.map(({ name, cells, count }) => (
          <div key={name} className="contents">
            <dt className="pt-4 font-semibold">{name}</dt>
            <dd
              aria-hidden="true"
              className="mt-1 grid auto-cols-fr grid-flow-col gap-1 max-sm:col-span-2 sm:mb-1"
              onMouseLeave={() => setPointed(null)}
            >
              {cells.map(({ state, question, href }, index) => {
                const look = `cell h-7 ${LOOK[state]}`;
                return href ? (
                  <a
                    key={index}
                    href={href}
                    tabIndex={-1}
                    className={look}
                    onMouseEnter={() => setPointed(question ?? null)}
                  />
                ) : (
                  <span key={index} className={look} style={{ "--at": index } as CSSProperties} />
                );
              })}
            </dd>
            <dd className="text-right font-bold tabular-nums">{count}</dd>
          </div>
        ))}
      </dl>
      <p aria-hidden="true" className="mt-4 flex min-h-6 flex-wrap gap-x-6 gap-y-1 text-small text-quiet">
        {pointed ? (
          <span className="line-clamp-1">{pointed}</span>
        ) : (
          <>
            <Key state="you">mentioned {who}</Key>
            <Key state="instead">named others</Key>
            {has("none") ? <Key state="none">named nobody</Key> : null}
            {has("unchecked") ? <Key state="unchecked">could not check</Key> : null}
            {has("unasked") ? <Key state="unasked">not asked yet</Key> : null}
          </>
        )}
      </p>
    </div>
  );
}

function Key({ state, children }: { state: CellState; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span className={`cell h-3.5 w-6 ${LOOK[state]}`} />
      {children}
    </span>
  );
}
