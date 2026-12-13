import type { CSSProperties } from "react";
import type { ReportView } from "@/lib/report-view";

const MOST_SHOWN = 8;

type Row = { name: string; answers: number; isYou: boolean };

/** Who was named, most often first, with you in your place. Each pen stroke is as long as the count. */
export function NamedList({
  score,
  you,
}: {
  score: NonNullable<ReportView["score"]>;
  you: string;
}) {
  const others: Row[] = score.competitorShare
    .slice(0, MOST_SHOWN)
    .map(({ name, answers }) => ({ name, answers, isYou: false }));
  const own: Row = { name: you, answers: score.mentionedCount, isYou: true };
  const place = others.findIndex(({ answers }) => answers <= own.answers);
  const rows = place === -1 ? [...others, own] : others.toSpliced(place, 0, own);
  const hidden = score.competitorShare.length - others.length;

  return (
    <>
      <ol className="mt-8">
        {rows.map(({ name, answers, isYou }) => (
          <li
            key={`${isYou}${name}`}
            className="grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-1 border-t border-line py-3 sm:grid-cols-[minmax(0,16rem)_1fr_auto]"
          >
            <span className={`[overflow-wrap:anywhere] ${isYou ? "font-bold" : ""}`}>
              {name}
              {isYou ? " (you)" : ""}
            </span>
            <span
              aria-hidden="true"
              className={`share order-last col-span-2 sm:order-none sm:col-span-1 ${isYou ? "share-you" : "share-instead"}`}
              style={{ "--share": answers / score.answeredCount } as CSSProperties}
            />
            <span className="text-right tabular-nums">
              {answers} of {score.answeredCount}
            </span>
          </li>
        ))}
      </ol>
      {hidden > 0 ? (
        <p className="border-t border-line pt-3 text-quiet">
          {hidden === 1 ? "1 more business was" : `${hidden} more businesses were`} named less often.
        </p>
      ) : null}
    </>
  );
}
