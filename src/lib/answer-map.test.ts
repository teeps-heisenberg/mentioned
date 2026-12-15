import { describe, expect, it } from "vitest";
import { mapRows } from "./answer-map";
import type { AnswerView, QuestionView } from "./report-view";

function answer(model: AnswerView["model"], more: Partial<AnswerView> = {}): AnswerView {
  return {
    model,
    modelId: "test",
    status: "ok",
    text: "An answer",
    mentioned: false,
    position: null,
    competitors: ["Matday"],
    sources: [],
    ...more,
  };
}

function question(position: number, answers: AnswerView[]): QuestionView {
  return { id: `q${position}`, position, text: `Question ${position}?`, answers };
}

describe("mapRows", () => {
  it("gives every kind of answer its own mark", () => {
    const [row] = mapRows(
      [
        question(1, [answer("chatgpt", { mentioned: true, position: 1 })]),
        question(2, [answer("chatgpt")]),
        question(3, [answer("chatgpt", { competitors: [] })]),
        question(4, [answer("chatgpt", { status: "error", text: null, mentioned: null })]),
        question(5, [answer("chatgpt", { status: "pending", text: null, mentioned: null })]),
      ],
      ["chatgpt"],
      5,
    );
    expect(row?.cells.map(({ state }) => state)).toEqual([
      "you",
      "instead",
      "none",
      "unchecked",
      "pending",
    ]);
    expect(row).toMatchObject({ mentioned: 1, answered: 3, settled: false });
  });

  it("holds a place for questions that are not written yet", () => {
    const [chatgpt, claude] = mapRows([question(1, [answer("chatgpt")])], ["chatgpt", "claude"], 20);
    expect(chatgpt?.cells).toHaveLength(20);
    expect(claude?.cells.every(({ state }) => state === "pending")).toBe(true);
    expect(claude?.cells[0]?.position).toBe(1);
    expect(claude?.cells[7]?.position).toBeNull();
  });

  it("is settled when nothing is waiting, also when nothing could be checked", () => {
    const failed = answer("gemini", { status: "error", text: null, mentioned: null });
    const [row] = mapRows([question(1, [failed])], ["gemini"], 1);
    expect(row).toMatchObject({ mentioned: 0, answered: 0, settled: true });
  });
});
