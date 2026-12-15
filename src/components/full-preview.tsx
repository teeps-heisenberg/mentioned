import { AnswerMap, type Cell, type MapRow } from "./answer-map";

/** y = mentioned, n = others were named. Invented, like the rest of the example. */
const INVENTED = [
  { name: "ChatGPT", marks: "nynynnnnynnnnnynnnnn" },
  { name: "Claude", marks: "nyyynnynynnynnynnynn" },
  { name: "Gemini", marks: "nynnnnnnynnynnnnnynn" },
];

const rows: MapRow[] = INVENTED.map(({ name, marks }) => {
  const cells: Cell[] = [...marks].map((mark) => ({ state: mark === "y" ? "you" : "instead" }));
  return {
    name,
    cells,
    count: `${cells.filter(({ state }) => state === "you").length} of ${cells.length}`,
  };
});
const answers = rows.flatMap(({ cells }) => cells);
const leftOut = answers.filter(({ state }) => state === "instead").length;

/** What paying adds, shown on the same invented business and with the parts of a real report. */
export function FullPreview() {
  return (
    <section className="page py-24 lg:py-32" aria-labelledby="full-preview-title">
      <h2 id="full-preview-title" className="max-w-[20em] text-title font-extrabold">
        The full report asks all three, then says what to fix first.
      </h2>
      <p className="mt-6 max-w-[40em] text-quiet">
        Still the invented <strong className="font-semibold text-text">Tidemark</strong>, now with
        20 questions on each assistant. Each mark is one answer.
      </p>
      <div className="mt-8">
        <AnswerMap rows={rows} />
      </div>
      <div className="mt-12 grid gap-x-12 gap-y-4 border-y border-line py-8 lg:grid-cols-12 lg:py-10">
        <div className="lg:col-span-8">
          <h3 className="text-lead font-bold">Write a page that compares you with Matday</h3>
          <p className="mt-2 max-w-[40em]">
            Use the question people ask as its heading and answer it in the first paragraph. Say
            honestly when Matday is the better choice, and when you are.
          </p>
        </div>
        <p className="text-small font-semibold lg:col-span-4 lg:pt-2">
          About 12 of the {leftOut} answers that left you out
        </p>
      </div>
    </section>
  );
}
