import { listNames } from "@/lib/words";
import { namesInOrder, sampleName, sampleReport } from "@/server/sample";
import { Instead, You } from "./marks";

const ROWS = 4;
const PER_ROW = 34;

/**
 * Every name the answers gave, in the order they gave them, running past both edges. It is the
 * finding itself: the same few businesses again and again, and the reader's own now and then.
 */
export function NameWall() {
  const { score } = sampleReport;
  const [top] = score?.competitorShare ?? [];
  if (!score || !top) return null;
  const rows = Array.from({ length: ROWS }, (_, row) =>
    namesInOrder.slice(row * PER_ROW, (row + 1) * PER_ROW),
  );
  return (
    <section className="edges py-24 lg:py-32" aria-labelledby="wall-title">
      <div className="page grid gap-x-12 gap-y-6 lg:grid-cols-12 lg:items-end">
        <h2 id="wall-title" className="text-title font-extrabold lg:col-span-7">
          Somebody gets recommended every time. Here it was mostly somebody else.
        </h2>
        <p className="max-w-[36em] lg:col-span-5">
          We asked 20 buyer questions and got {score.answeredCount} answers.{" "}
          {listNames([top.name], 1)} was in {top.answers} of them. {sampleName} was in{" "}
          {score.mentionedCount}. These are the names, in the order the assistants gave them.
        </p>
      </div>
      <div aria-hidden="true" className="mt-14 space-y-3 text-title font-bold lg:mt-16 lg:space-y-5">
        {rows.map((names, row) => (
          <div key={row} className="wall-row">
            {names.map(({ name, you }, at) => (
              <span key={at}>{you ? <You>{name}</You> : <Instead>{name}</Instead>}</span>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}
