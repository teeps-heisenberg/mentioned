import { describe, expect, it } from "vitest";
import { excerpt, markUp, shorten, type Block } from "./answer-text";

const you = { names: ["Acme Tools", "AcmeTools", "acmetools.com"], domain: "acmetools.com" };
const mark = (text: string, others: string[] = []) => markUp(text, you, others);
const plain = (blocks: Block[]) => blocks.map(({ parts }) => parts.map(({ text }) => text).join(""));
const marked = (blocks: Block[]) =>
  blocks.flatMap(({ parts }) => parts.filter((part) => part.mark).map((p) => [p.mark, p.text]));

describe("markUp", () => {
  it("marks you and the others, and leaves the words alone", () => {
    const blocks = mark("Try Bolt, or **Acme Tools** for less.", ["Bolt"]);
    expect(plain(blocks)).toEqual(["Try Bolt, or Acme Tools for less."]);
    expect(marked(blocks)).toEqual([
      ["instead", "Bolt"],
      ["you", "Acme Tools"],
    ]);
  });

  it("turns markdown into plain blocks", () => {
    const blocks = mark("## Top picks\n\nFirst line\nsame paragraph\n\n- **One**: good\n2. Two\n\n---");
    expect(blocks.map(({ kind }) => kind)).toEqual(["heading", "paragraph", "item", "item"]);
    expect(plain(blocks)).toEqual(["Top picks", "First line same paragraph", "One: good", "Two"]);
  });

  it("reads a table out row by row, with the heading of each column", () => {
    const blocks = mark(
      "| Tool | Best for | Why |\n|---|:---:|---|\n| **Bolt** | Teams | It is fast. |\n| Acme Tools | | Free |",
      ["Bolt"],
    );
    expect(blocks.map(({ kind }) => kind)).toEqual(["item", "item"]);
    expect(plain(blocks)).toEqual([
      "Bolt. Best for: Teams. Why: It is fast.",
      "Acme Tools. Why: Free.",
    ]);
    expect(marked(blocks)).toEqual([
      ["instead", "Bolt"],
      ["you", "Acme Tools"],
    ]);
  });

  it("reads out a table that compares businesses side by side", () => {
    const blocks = mark("Short version:\n| | Bolt | Acme Tools |\n|---|---|---|\n| Price | $5 | $4 |", ["Bolt"]);
    expect(plain(blocks)).toEqual(["Short version:", "Price. Bolt: $5. Acme Tools: $4."]);
  });

  it("keeps lines with bars that are not a table", () => {
    expect(plain(mark("| Bolt | $5 |"))).toEqual(["Bolt, $5"]);
    expect(plain(mark("|---|---|"))).toEqual([]);
  });

  it("does not break a cell at a bar that belongs to its text", () => {
    const blocks = mark("| Tool | Note |\n|---|---|\n| Bolt | this \\| that |");
    expect(plain(blocks)).toEqual(["Bolt. Note: this | that."]);
  });

  it("makes web links clickable and drops tracking", () => {
    const [block] = mark("See ([g2.com](https://www.g2.com/a?utm_source=openai)).");
    expect(block?.parts).toEqual([
      { text: "See (" },
      { text: "g2.com", href: "https://www.g2.com/a" },
      { text: ")." },
    ]);
  });

  it("never makes a link from anything but a web address", () => {
    const [block] = mark("[click](javascript:alert(1)) now");
    expect(block?.parts.every(({ href }) => href === undefined)).toBe(true);
  });

  it("marks a link to your site as you, even when its words are not your name", () => {
    const blocks = mark("See [their website](https://www.acmetools.com/pricing).");
    expect(marked(blocks)).toEqual([["you", "their website"]]);
  });

  it("marks a name that has bold inside it", () => {
    expect(marked(mark("Try **Acme** Tools."))).toEqual([["you", "Acme Tools"]]);
  });

  it("gives you the mark when a rival's name is inside yours", () => {
    expect(marked(mark("Try Acme Tools.", ["Acme"]))).toEqual([["you", "Acme Tools"]]);
  });

  it("shows tags as text", () => {
    expect(plain(mark("<img src=x onerror=alert(1)>"))).toEqual(["<img src=x onerror=alert(1)>"]);
  });

  it("keeps underscores and stars that are not formatting", () => {
    expect(plain(mark("Use snake_case_name and 2 * 3 * 4"))).toEqual([
      "Use snake_case_name and 2 * 3 * 4",
    ]);
  });
});

describe("excerpt", () => {
  const long = (text: string) => `${text} ${"word ".repeat(60)}`.trim();

  it("shows a short answer whole", () => {
    const blocks = mark("One.\n\nTwo.");
    expect(excerpt(blocks)).toEqual({ blocks, before: false, after: false });
  });

  it("starts at the top when you are not mentioned", () => {
    const blocks = mark([long("A"), long("B"), long("C")].join("\n\n"));
    const result = excerpt(blocks);
    expect(result.blocks[0]).toBe(blocks[0]);
    expect(result).toMatchObject({ before: false, after: true });
  });

  it("starts where you are mentioned when that is further down", () => {
    const blocks = mark([long("A"), long("B"), long("Acme Tools is here")].join("\n\n"));
    const result = excerpt(blocks);
    expect(result.blocks).toEqual([blocks[2]]);
    expect(result).toMatchObject({ before: true, after: false });
  });
});

describe("shorten", () => {
  const blocks = markUp("Start with Kit today.\n\n- Then look at Ghost and others.", you, ["Kit", "Ghost"]);
  const read = (most: number) =>
    shorten(blocks, most).map(({ parts }) => parts.map(({ text }) => text).join(""));

  it("keeps everything when there is room", () => {
    expect(shorten(blocks, 500)).toEqual(blocks);
  });

  it("stops between two words and says so", () => {
    expect(read(30)).toEqual(["Start with Kit today.", "Then…"]);
  });

  it("never marks half a name", () => {
    const [block] = shorten(blocks, 12);
    expect(block?.parts).toEqual([{ text: "Start with " }, { text: "…" }]);
  });
});
