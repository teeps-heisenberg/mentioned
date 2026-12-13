import { describe, expect, it } from "vitest";
import type { Profile } from "@/lib/profile";
import { fakeReader } from "./providers/fake";
import { writeQuestions } from "./question-gen";

const profile: Profile = {
  name: "Acme Tools",
  what: "a booking tool",
  who: "small hotels",
  category: "hotel booking software",
  location: null,
};
const wait = async () => {};
const q = (text: string, kind = "best_for") => ({ text, kind });
const good = Array.from({ length: 8 }, (_, i) => q(`What is the best booking tool for hotel ${i}?`));

function write(replies: unknown[][], options: Partial<Parameters<typeof writeQuestions>[2]> = {}) {
  const sent: string[] = [];
  const reader = fakeReader(({ data, instructions }) => {
    sent.push(`${instructions}\n${data}`);
    return { questions: replies[sent.length - 1] ?? [] };
  });
  const result = writeQuestions(
    { profile, domain: "acmetools.com" },
    reader,
    { count: 5, wait, ...options },
  );
  return { result, sent };
}

describe("writeQuestions", () => {
  it("returns exactly the number asked for", async () => {
    const { questions } = await write([good]).result;
    expect(questions).toEqual(good.slice(0, 5));
  });

  it("drops a question that names the business, because it would give the answer away", async () => {
    const { questions } = await write([
      [q("Is Acme Tools good for hotels?"), q("Is acmetools.com safe to use?"), ...good],
    ]).result;
    expect(questions).toEqual(good.slice(0, 5));
  });

  it("drops a question that only lets named businesses win", async () => {
    const closed = [
      "How do Calendly, Acuity Scheduling, and YouCanBookMe compare for client appointments?",
      "Is Matday or Fernbook better for someone who teaches alone?",
      "Trello vs Asana: which suits a small team?",
      "How does Trello compare with Asana for a small team?",
    ].map((text) => q(text, "comparison"));
    const { questions } = await write([[...closed, ...good]]).result;
    expect(questions).toEqual(good.slice(0, 5));
  });

  it("keeps questions where any business could be the answer", async () => {
    const open = [
      q("What are the best alternatives to Calendly for client meetings?", "alternatives"),
      q("Which booking tools work well with Google Calendar and Zoom?"),
      q("How do the leading CRMs compare for a small B2B company?", "comparison"),
      q("Is there a better option than Calendly for a solo consultant?", "alternatives"),
    ];
    const { questions } = await write([[...open, ...good]]).result;
    expect(questions).toEqual([...open, good[0]]);
  });

  it("drops repeats, empty ones and ones that are far too long", async () => {
    const { questions } = await write([
      [good[0]!, q(good[0]!.text.toUpperCase()), q("Best?"), q(`${"a ".repeat(200)}?`), ...good],
    ]).result;
    expect(questions).toEqual(good.slice(0, 5));
  });

  it("does not repeat a question the report already has", async () => {
    const { questions } = await write([good], { count: 3, existing: [good[0]!.text] }).result;
    expect(questions).toEqual(good.slice(1, 4));
  });

  it("drops a local question when the business is not local", async () => {
    const { questions } = await write([[q("Which booking tool in Leeds is best?", "local"), ...good]])
      .result;
    expect(questions.every(({ kind }) => kind !== "local")).toBe(true);
  });

  it("asks once more when too few are usable", async () => {
    const { result, sent } = write([good.slice(0, 2), good]);
    expect((await result).questions).toHaveLength(5);
    expect(sent).toHaveLength(2);
  });

  it("fails rather than run with fewer questions", async () => {
    const { result, sent } = write([good.slice(0, 2), good.slice(0, 2)]);
    await expect(result).rejects.toMatchObject({ kind: "unusable" });
    expect(sent).toHaveLength(2);
  });
});
