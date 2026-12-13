import type { CSSProperties } from "react";
import { MODEL_LABEL, type AnswerView, type ReportView } from "@/lib/report-view";

const MOST_SHOWN = 10;

type Model = AnswerView["model"];
type Score = NonNullable<ReportView["score"]>;
type Row = { name: string; answers: number; perModel: Partial<Record<Model, number>>; isYou: boolean };

/** On a phone a name gets a line of its own, so it never breaks in the middle of a word. */
const ROW = "max-sm:grid max-sm:grid-cols-4";

/**
 * Who each assistant named, side by side, with you in your place. The stroke is the total. The
 * roles are written out because a table laid out as a grid loses them in some browsers.
 */
export function Leaderboard({
  score,
  you,
  models,
}: {
  score: Score;
  you: string;
  models: readonly Model[];
}) {
  const others: Row[] = score.competitorShare
    .slice(0, MOST_SHOWN)
    .map(({ name, answers, perModel }) => ({ name, answers, perModel, isYou: false }));
  const own: Row = {
    name: you,
    answers: score.mentionedCount,
    perModel: Object.fromEntries(
      models.map((model) => [model, score.perModel[model]?.mentioned ?? 0]),
    ),
    isYou: true,
  };
  const place = others.findIndex(({ answers }) => answers <= own.answers);
  const rows = place === -1 ? [...others, own] : others.toSpliced(place, 0, own);
  const hidden = score.competitorShare.length - others.length;

  return (
    <>
      <table role="table" className="mt-8 w-full border-collapse text-left max-sm:block">
        <caption className="sr-only">How many answers named each business</caption>
        <thead role="rowgroup" className="max-sm:block">
          <tr role="row" className={`align-bottom text-small ${ROW}`}>
            <th
              role="columnheader"
              scope="col"
              className="w-full pr-3 pb-3 font-normal text-quiet max-sm:col-span-4 max-sm:pb-1"
            >
              Named in
            </th>
            {models.map((model) => (
              <Head
                key={model}
                label={MODEL_LABEL[model]}
                answered={score.perModel[model]?.answered ?? 0}
              />
            ))}
            <Head label="All" answered={score.answeredCount} />
          </tr>
        </thead>
        <tbody role="rowgroup" className="max-sm:block">
          {rows.map(({ name, answers, perModel, isYou }) => (
            <tr
              role="row"
              key={`${isYou}${name}`}
              className={`border-t border-line ${ROW} ${isYou ? "font-bold" : ""}`}
            >
              <th
                role="rowheader"
                scope="row"
                className={`pt-3 [overflow-wrap:anywhere] max-sm:col-span-4 sm:pr-3 sm:pb-3 ${isYou ? "" : "font-normal"}`}
              >
                {name}
                {isYou ? " (you)" : ""}
                <span
                  aria-hidden="true"
                  className={`share mt-1 ${isYou ? "share-you" : "share-instead"}`}
                  style={{ "--share": answers / score.answeredCount } as CSSProperties}
                />
              </th>
              {models.map((model) => (
                <td
                  key={model}
                  role="cell"
                  className="pt-1 pb-3 text-right align-top tabular-nums sm:pt-3 sm:pl-8"
                >
                  {score.perModel[model]?.answered ? (perModel[model] ?? 0) : "?"}
                </td>
              ))}
              <td
                role="cell"
                className="pt-1 pb-3 text-right align-top font-bold tabular-nums sm:pt-3 sm:pl-8"
              >
                {answers}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {hidden > 0 ? (
        <p className="border-t border-line pt-3 text-quiet">
          {hidden === 1 ? "1 more business was" : `${hidden} more businesses were`} named less often.
        </p>
      ) : null}
    </>
  );
}

function Head({ label, answered }: { label: string; answered: number }) {
  return (
    <th
      role="columnheader"
      scope="col"
      className="pb-3 text-right font-semibold whitespace-nowrap sm:pl-8"
    >
      {label}
      <span className="block font-normal text-quiet">
        {answered > 0 ? `of ${answered}` : "no answers"}
      </span>
    </th>
  );
}
