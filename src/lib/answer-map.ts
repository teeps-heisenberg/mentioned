import type { AnswerView, QuestionView } from "./report-view";

export type CellState = "you" | "instead" | "none" | "unchecked" | "pending" | "unasked";

export const ASSISTANTS: readonly AnswerView["model"][] = ["chatgpt", "claude", "gemini"];
/** How many questions a full report has. */
export const FULL_QUESTIONS = 20;

function stateOf(answer: AnswerView | undefined): CellState {
  if (!answer || answer.status === "pending") return "pending";
  if (answer.status === "error") return "unchecked";
  if (answer.mentioned) return "you";
  return answer.competitors.length > 0 ? "instead" : "none";
}

/**
 * One row for each assistant and one cell for each question. `total` is how many questions there
 * will be, so the map has its full size before the questions are written.
 */
export function mapRows(
  questions: readonly QuestionView[],
  models: readonly AnswerView["model"][],
  total: number,
) {
  const columns = Array.from(
    { length: Math.max(total, questions.length) },
    (_, index) => questions[index],
  );
  return models.map((model) => {
    const cells = columns.map((question) => ({
      state: stateOf(question?.answers.find((answer) => answer.model === model)),
      position: question?.position ?? null,
      text: question?.text ?? null,
    }));
    const count = (...states: CellState[]) =>
      cells.filter(({ state }) => states.includes(state)).length;
    return {
      model,
      cells,
      mentioned: count("you"),
      answered: count("you", "instead", "none"),
      settled: count("pending") === 0,
    };
  });
}
