import { findMentions, type Span } from "./mention";
import { domainOf } from "./url";

/** A stretch of an answer that looks the same throughout. */
export type Part = { text: string; mark?: "you" | "instead"; href?: string };
export type Block = { kind: "paragraph" | "heading" | "item"; parts: Part[] };

type Link = Span & { href: string };
type You = { names: readonly string[]; domain: string | null };

/**
 * Turns an assistant's answer into blocks of plain text with marks and links. Assistants write
 * light markdown. Everything comes out as text, never as HTML, and only web links survive.
 */
export function markUp(answer: string, you: You, others: readonly string[]): Block[] {
  return splitBlocks(answer)
    .map(({ kind, raw }) => {
      const { text, links } = readInline(raw);
      return { kind, parts: splitParts(text, links, you, others) };
    })
    .filter(({ parts }) => parts.length > 0);
}

function splitBlocks(answer: string): { kind: Block["kind"]; raw: string }[] {
  const blocks: { kind: Block["kind"]; raw: string }[] = [];
  let paragraph: string[] = [];
  const endParagraph = () => {
    if (paragraph.length > 0) blocks.push({ kind: "paragraph", raw: paragraph.join(" ") });
    paragraph = [];
  };

  const lines = answer.split("\n").map((text) => text.trim());
  let columns: string[] | null = null;
  for (const [index, line] of lines.entries()) {
    if (!line.startsWith("|")) columns = null;
    else if (!columns && TABLE_RULE.test(lines[index + 1] ?? "")) {
      endParagraph();
      columns = cellsOf(line);
      continue;
    }
    const heading = /^#{1,6}\s+(.+)$/.exec(line)?.[1];
    const item = /^(?:[-*+•]|\d{1,2}[.)])\s+(.+)$/.exec(line)?.[1];
    if (!line || /^[-*_|:\s]{3,}$/.test(line)) {
      endParagraph();
    } else if (heading || item || line.startsWith("|")) {
      endParagraph();
      const row = () => (columns ? readRow(cellsOf(line), columns) : cellsOf(line).filter(Boolean).join(", "));
      blocks.push({ kind: heading ? "heading" : "item", raw: heading ?? item ?? row() });
    } else {
      paragraph.push(line.replace(/^>\s*/, ""));
    }
  }
  endParagraph();
  return blocks;
}

/** The line of dashes that makes the line above it the headings of a table. */
const TABLE_RULE = /^\|(?:\s*:?-+:?\s*\|)+$/;

function cellsOf(line: string): string[] {
  return line
    .replace(/^\||(?<!\\)\|$/g, "")
    .split(/(?<!\\)\|/)
    .map((cell) => cell.replace(/\\\|/g, "|").trim());
}

/**
 * One table row as a line of text: "Bolt. Best for: teams. Price: $5." A table with long cells
 * does not fit a phone, and an answer is there to be read.
 */
function readRow(cells: readonly string[], columns: readonly string[]): string {
  return cells
    .map((cell, index) => {
      if (!cell) return "";
      const column = index > 0 ? columns[index] : "";
      const words = column ? `${column}: ${cell}` : cell;
      return /[.!?]\W{0,3}$/.test(words) ? words : `${words}.`;
    })
    .filter(Boolean)
    .join(" ");
}

/** Removes the markdown signs and remembers where the links were. */
function readInline(raw: string): { text: string; links: Link[] } {
  const links: Link[] = [];
  const unstyled = raw
    .replace(/(\*\*|__)(?=\S)(.+?)(?<=\S)\1/g, "$2")
    .replace(/(?<![\w*])([*_])(?=\S)([^*_]+?)(?<=\S)\1(?![\w*])/g, "$2")
    .replace(/`([^`]+)`/g, "$1");

  let text = "";
  let end = 0;
  for (const match of unstyled.matchAll(/\[([^\]]+)\]\(([^()\s]+(?:\([^()\s]*\))?[^()\s]*)\)/g)) {
    const [whole, label = "", address = ""] = match;
    text += unstyled.slice(end, match.index);
    const href = webLink(address);
    if (href) links.push({ start: text.length, end: text.length + label.length, href });
    text += label;
    end = match.index + whole.length;
  }
  return { text: text + unstyled.slice(end), links };
}

function webLink(address: string): string | null {
  if (domainOf(address) === null) return null;
  const url = new URL(address);
  url.searchParams.delete("utm_source");
  return url.href;
}

function splitParts(text: string, links: Link[], you: You, others: readonly string[]): Part[] {
  const own = [
    ...findMentions(text, you.names),
    ...links.filter(({ href }) => you.domain !== null && domainOf(href) === you.domain),
  ];
  const rivals = others.flatMap((name) => findMentions(text, [name]));
  const covering = <T extends Span>(spans: readonly T[], at: number) =>
    spans.find(({ start, end }) => at >= start && at < end);

  const edges = [...own, ...rivals, ...links].flatMap(({ start, end }) => [start, end]);
  const cuts = [...new Set([0, ...edges, text.length])].sort((a, b) => a - b);

  const parts: Part[] = [];
  for (const [index, start] of cuts.slice(0, -1).entries()) {
    const part: Part = { text: text.slice(start, cuts[index + 1]) };
    if (covering(own, start)) part.mark = "you";
    else if (!overlapsOwn(covering(rivals, start), own) && covering(rivals, start)) {
      part.mark = "instead";
    }
    const link = covering(links, start);
    if (link) part.href = link.href;

    const last = parts.at(-1);
    if (last && last.mark === part.mark && last.href === part.href) last.text += part.text;
    else if (part.text) parts.push(part);
  }
  return parts;
}

function overlapsOwn(span: Span | undefined, own: readonly Span[]): boolean {
  return span !== undefined && own.some(({ start, end }) => span.start < end && span.end > start);
}

const EXCERPT_LENGTH = 420;

/** The part of a long answer worth reading first: where you are mentioned, or the beginning. */
export function excerpt(blocks: Block[]): { blocks: Block[]; before: boolean; after: boolean } {
  const length = ({ parts }: Block) => parts.reduce((sum, { text }) => sum + text.length, 0);
  const take = (from: number) => {
    let total = 0;
    let to = from;
    while (to < blocks.length && (to === from || total < EXCERPT_LENGTH)) {
      total += length(blocks[to]!);
      to += 1;
    }
    return to;
  };

  const firstMention = blocks.findIndex(({ parts }) => parts.some(({ mark }) => mark === "you"));
  const start = firstMention >= take(0) ? firstMention : 0;
  const end = take(start);
  return { blocks: blocks.slice(start, end), before: start > 0, after: end < blocks.length };
}

/** The opening of an answer, cut between words, for a place with room for a few lines. */
export function shorten(blocks: readonly Block[], most: number): Block[] {
  const short: Block[] = [];
  let left = most;
  for (const { kind, parts } of blocks) {
    const kept: Part[] = [];
    for (const part of parts) {
      if (part.text.length <= left) {
        kept.push(part);
        left -= part.text.length;
        continue;
      }
      // A name that was cut in half would carry a mark it has not earned.
      const whole = part.mark ? "" : part.text.slice(0, left).replace(/\s*\S*$/, "");
      const words = whole.replace(/[^\p{L}\p{N})]+$/u, "");
      kept.push({ ...part, text: `${words}…`, mark: undefined });
      return [...short, { kind, parts: kept }];
    }
    short.push({ kind, parts: kept });
  }
  return short;
}
