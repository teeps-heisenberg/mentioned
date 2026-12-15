import "server-only";
import content from "@/content/sample-report.json";
import { markUp, shorten, type Block } from "@/lib/answer-text";
import { brandKey, brandVariants } from "@/lib/brand";
import { reportViewSchema, type Access, type AnswerView } from "@/lib/report-view";
import { listNames, ordinal } from "@/lib/words";

/**
 * One real paid report, kept as a file: 20 questions asked about buttondown.com on 14 December
 * 2026. Nothing in it was written by us or left out, except the ids. The landing page takes its
 * examples from it, so what a visitor sees there is what the product makes.
 */
export const sampleReport = reportViewSchema.parse(content);

export const NO_ACCESS: Access = {
  report: false,
  tracker: false,
  subscription: null,
  ending: null,
  key: null,
};

export const sampleName = sampleReport.subject;
const you = { names: brandVariants(sampleName, sampleReport.domain), domain: sampleReport.domain };

export type HeroAnswer = {
  position: number;
  question: string;
  mentioned: boolean;
  blocks: Block[];
  verdict: string;
  detail: string;
};

const HERO_LENGTH = 215;
/** "([techradar.com](https://...))" after a sentence. The full report keeps them. */
const CITATIONS = /\s*\((?:\[[^\]]+\]\([^()\s]+\)[,;\s]*)+\)/g;

function heroAnswer(question: string, position: number, answer: AnswerView): HeroAnswer {
  const all = markUp((answer.text ?? "").replace(CITATIONS, ""), you, answer.competitors);
  const isMention = ({ parts }: Block) => parts.some(({ mark }) => mark === "you");
  // Start where the reader is named, or at the beginning.
  const blocks = shorten(all.slice(Math.max(all.findIndex(isMention), 0)), HERO_LENGTH).map(
    ({ kind, parts }) => ({ kind, parts: parts.map(({ text, mark }) => ({ text, mark })) }),
  );
  const mentioned = answer.mentioned === true;
  const before = answer.competitors.slice(0, (answer.position ?? 1) - 1);
  return {
    position,
    question,
    mentioned,
    blocks,
    verdict: mentioned
      ? `ChatGPT named ${sampleName} ${ordinal(answer.position ?? 1)}.`
      : `ChatGPT did not mention ${sampleName}.`,
    detail: mentioned
      ? `${listNames(before, 3)} came before it.`
      : `It named ${listNames(answer.competitors, 3)} instead.`,
  };
}

/** What ChatGPT said to each of the 20 questions, short enough for the top of the landing page. */
export const heroAnswers = sampleReport.questions.flatMap(({ text, position, answers }) =>
  answers
    .filter(({ model }) => model === "chatgpt")
    .map((answer) => heroAnswer(text, position, answer)),
);

const spelling = new Map(
  (sampleReport.score?.competitorShare ?? []).map(({ name }) => [brandKey(name), name]),
);

/** Every name the 60 answers gave, in the order they gave them, with one spelling for each. */
export const namesInOrder = sampleReport.questions.flatMap(({ answers }) =>
  answers.flatMap(({ competitors, mentioned, position }) => {
    const names = [...new Set(competitors.map((name) => spelling.get(brandKey(name)) ?? name))].map(
      (name) => ({ name, you: false }),
    );
    return mentioned ? names.toSpliced((position ?? 1) - 1, 0, { name: sampleName, you: true }) : names;
  }),
);
