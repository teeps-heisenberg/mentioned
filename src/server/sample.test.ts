import { describe, expect, it } from "vitest";
import { listPageOn } from "@/lib/list-pages";
import { scoreRun } from "@/lib/score";
import { heroAnswers, namesInOrder, sampleReport } from "./sample";

describe("the public example", () => {
  it("is a finished report that can be read and not bought, retried or tracked", () => {
    expect(sampleReport).toMatchObject({
      isSample: true,
      status: "done",
      full: true,
      canRetry: false,
      canDescribe: false,
      tracker: null,
    });
  });

  it("has counts that follow from its own 60 answers", () => {
    const answers = sampleReport.questions.flatMap(({ answers }) =>
      answers.map(({ status, ...answer }) => ({
        ...answer,
        status: status === "ok" ? ("ok" as const) : ("error" as const),
      })),
    );
    const { mentionedCount, answeredCount, perModel } = scoreRun(answers);
    expect(answers).toHaveLength(60);
    expect(sampleReport.score).toMatchObject({ mentionedCount, answeredCount, perModel });
  });

  it("starts its fixes with the lists to be on, which it can link to", () => {
    const [first] = sampleReport.fixes ?? [];
    expect(first?.sources).not.toHaveLength(0);
    for (const site of first?.sources ?? []) {
      expect(listPageOn(site, sampleReport.questions)).toMatch(/^https:/);
    }
  });

  it("shows every ChatGPT answer in the hero, short, with the name marked where it was named", () => {
    expect(heroAnswers).toHaveLength(20);
    for (const { mentioned, blocks } of heroAnswers) {
      const parts = blocks.flatMap((block) => block.parts);
      expect(parts.some(({ mark }) => mark === "you")).toBe(mentioned);
      expect(parts.map(({ text }) => text).join("").length).toBeLessThan(320);
      expect(parts.some(({ href }) => href)).toBe(false);
    }
  });

  it("lists the names as often as the answers gave them", () => {
    const names = namesInOrder.map(({ name }) => name);
    expect(namesInOrder.filter(({ you }) => you)).toHaveLength(
      sampleReport.score?.mentionedCount ?? 0,
    );
    for (const { name, answers } of sampleReport.score?.competitorShare.slice(0, 5) ?? []) {
      expect(names.filter((one) => one === name)).toHaveLength(answers);
    }
  });
});
