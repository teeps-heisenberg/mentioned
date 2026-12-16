import { describe, expect, it, vi } from "vitest";
import { writeFixes } from "./fix-list";
import { fakeReader } from "./providers/fake";

const profile = {
  name: "Acme Tools",
  what: "a booking tool",
  who: "small hotels",
  category: "hotel booking software",
  location: null,
};
const left = (position: number, text: string, source: string) => ({
  position,
  text,
  answers: [
    {
      model: "chatgpt" as const,
      status: "ok" as const,
      mentioned: false,
      competitors: ["Bolt"],
      sources: [{ url: `https://${source}/page`, title: "" }],
    },
  ],
});
const questions = [
  left(1, "What is the best tool for a small hotel?", "reviews.com"),
  left(2, "Which tool takes payments?", "reviews.com"),
  left(3, "What are good alternatives to Bolt?", "forum.com"),
];
const how = "Write one page that answers this question in the first paragraph, in plain words.";
const good = [
  { title: "Write a page about payments", how, because: ["Q2"] },
  { title: "Ask to be added to the list on reviews.com", how, because: ["S1"] },
  { title: "Compare yourself with Bolt", how, because: ["Q3", "S2"] },
];

const wait = async () => {};
const write = (reply: unknown[] | (() => unknown[])) => {
  const answer = vi.fn(() => ({ fixes: typeof reply === "function" ? reply() : reply }));
  return {
    answer,
    result: writeFixes({ profile, domain: "acme.com", questions }, fakeReader(answer), { wait }),
  };
};

describe("writeFixes", () => {
  it("ties each fix to its evidence and puts the one behind most answers first", async () => {
    const { fixes } = await write(good).result;
    expect(fixes.map(({ title, answers }) => [title, answers])).toEqual([
      ["Ask to be added to the list on reviews.com", 2],
      ["Write a page about payments", 1],
      ["Compare yourself with Bolt", 1],
    ]);
    expect(fixes[0]).toMatchObject({ questions: [], sources: ["reviews.com"] });
    expect(fixes[2]).toMatchObject({ questions: [3], sources: ["forum.com"] });
  });

  it("counts a fix about a list only by the answers that found the list", async () => {
    const listed = left(1, "What is the best hotel tool?", "reviews.com/best-hotel-tools");
    const asked = [listed, ...questions.slice(1)];
    const { fixes } = await writeFixes(
      { profile, domain: "acme.com", questions: asked },
      fakeReader(() => ({
        fixes: [
          ...good.slice(0, 1),
          good[2],
          { title: "Get on the lists", how, because: ["Q1", "Q2", "Q3", "S1", "S2", "S3"] },
        ],
      })),
      { wait },
    );
    expect(fixes.find(({ title }) => title === "Get on the lists")).toMatchObject({
      answers: 1,
      questions: [],
      sources: ["reviews.com"],
    });
  });

  it.each([
    ["no evidence", { because: [] }],
    ["evidence that does not exist", { because: ["Q9"] }],
    ["a number we did not give it", { how: `${how} It will bring 40 new guests.` }],
    ["a website we did not give it", { how: `${how} Then post it on spam.example.` }],
    ["the same title again", { title: "Write a page about payments!" }],
    ["too little to act on", { how: "Do it." }],
  ])("drops a fix with %s", async (_name, flaw) => {
    const bad = { title: "Do another thing well", how, because: ["Q1"], ...flaw };
    const { fixes } = await write([...good, bad]).result;
    expect(fixes).toHaveLength(3);
    expect(fixes.map(({ title }) => title)).not.toContain(bad.title);
  });

  it("asks once more when too little is usable, then gives up", async () => {
    let tries = 0;
    const second = write(() => (tries++ === 0 ? [] : good));
    expect((await second.result).fixes).toHaveLength(3);
    const never = write([]);
    await expect(never.result).rejects.toMatchObject({ kind: "unusable" });
    expect(never.answer).toHaveBeenCalledTimes(2);
  });

  it("replaces the dashes models like with commas", async () => {
    const dashed = { title: "Write a price page", how: how.replace(", in", " \u2014 in"), because: ["Q1"] };
    const { fixes } = await write([dashed, ...good]).result;
    expect(fixes.find(({ title }) => title === dashed.title)?.how).toBe(how);
  });

  it("gives at most five", async () => {
    const many = Array.from({ length: 8 }, (_, i) => ({
      title: `Write about ${"abcdefgh"[i]} for your guests`,
      how,
      because: ["Q1"],
    }));
    expect((await write(many).result).fixes).toHaveLength(5);
  });

  it("has nothing to say, and spends nothing, when no answer left the business out", async () => {
    const reader = vi.fn();
    const result = await writeFixes(
      { profile, domain: "acme.com", questions: [] },
      fakeReader(reader),
    );
    expect(result).toEqual({ fixes: [], costUsd: 0 });
    expect(reader).not.toHaveBeenCalled();
  });
});
