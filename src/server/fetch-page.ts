import "server-only";
import { lookup as resolveHost, type LookupAddress } from "node:dns";
import http, { type IncomingHttpHeaders, type IncomingMessage } from "node:http";
import https from "node:https";
import { isIP, type LookupFunction } from "node:net";
import type { Readable } from "node:stream";
import { createBrotliDecompress, createGunzip, createInflate } from "node:zlib";
import { Parser } from "htmlparser2";
import { isPublicAddress, parseWebsite } from "@/lib/url";
import { AppError } from "./errors";

const MAX_REDIRECTS = 3;
/** Most pages arrive within a second. One that takes this long has usually stalled for good. */
const FIRST_TRY_MS = 4_000;
const MAX_BYTES = 1_000_000;
/** About 3,000 tokens. The top of a home page says what a business does. */
const MAX_TEXT = 12_000;

export type OpenedPage = { status: number; headers: IncomingHttpHeaders; body: Buffer };
type OpenPage = (url: string, signal: AbortSignal) => Promise<OpenedPage>;

/**
 * Reads a public web page as plain text. Every address, the first and each redirect, must be a
 * public website, and the connection itself refuses private addresses (see `openPage`).
 */
export async function fetchPage(
  start: string,
  {
    signal,
    open = openPage,
    firstTryMs = FIRST_TRY_MS,
  }: { signal: AbortSignal; open?: OpenPage; firstTryMs?: number },
): Promise<string> {
  // A connection can stall half way on a site that is fine, and a new one then works at once.
  const openTwice = (address: string) =>
    open(address, AbortSignal.any([signal, AbortSignal.timeout(firstTryMs)])).catch((cause: unknown) => {
      if (cause instanceof AppError || signal.aborted) throw cause;
      return open(address, signal);
    });
  let url = start;
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    assertPublicWebsite(url);
    const page = await openTwice(url).catch((cause: unknown) => {
      throw cause instanceof AppError ? cause : unreachable(cause);
    });

    const { location } = page.headers;
    if (page.status >= 300 && page.status < 400 && location && URL.canParse(location, url)) {
      url = new URL(location, url).href;
      continue;
    }
    if (page.status !== 200) throw unreachable(new Error(`Status ${page.status}`));

    const type = page.headers["content-type"] ?? "text/html";
    if (!/text\/html|application\/xhtml\+xml/i.test(type)) {
      throw unreachable(new Error("Not a web page"));
    }
    return pageText(decode(page.body, type));
  }
  throw unreachable(new Error("Too many redirects"));
}

function assertPublicWebsite(url: string) {
  const parsed = parseWebsite(url);
  if (parsed.ok) return;
  throw parsed.reason === "blocked" ? blocked() : unreachable(new Error("Not a website address"));
}

function blocked() {
  return new AppError("blocked_address", "That is not a public website address.");
}

function unreachable(cause: unknown) {
  return new AppError(
    "site_unreachable",
    "We could not load that site. Describe your business instead.",
    { cause },
  );
}

/**
 * One request, no redirects. The address check runs inside the connection's own name lookup, so
 * the address that was checked is the address that is used: a name that answers with a public
 * address first and a private one a moment later gets nowhere.
 */
export async function openPage(
  url: string,
  signal: AbortSignal,
  isAllowed: (address: string) => boolean = isPublicAddress,
): Promise<OpenedPage> {
  const { protocol, hostname } = new URL(url);
  // A literal address skips the lookup, so it is checked here.
  const literal = hostname.replace(/^\[|\]$/g, "");
  if (isIP(literal) && !isAllowed(literal)) throw blocked();

  const response = await new Promise<IncomingMessage>((resolve, reject) => {
    const request = (protocol === "https:" ? https : http).get(
      url,
      {
        signal,
        agent: false,
        lookup: checkedLookup(isAllowed),
        headers: {
          "user-agent": "Mozilla/5.0 (compatible; MentionedBot/1.0)",
          accept: "text/html,application/xhtml+xml",
          "accept-encoding": "gzip, br, deflate",
          "accept-language": "en",
        },
      },
      resolve,
    );
    request.on("error", reject);
  });

  try {
    const body = await readLimited(unpacked(response));
    return { status: response.statusCode ?? 0, headers: response.headers, body };
  } finally {
    response.destroy();
  }
}

function checkedLookup(isAllowed: (address: string) => boolean): LookupFunction {
  return (hostname, options, callback) => {
    resolveHost(hostname, { ...options, all: true }, (error, addresses: LookupAddress[]) => {
      const [first] = addresses ?? [];
      if (error || !first) return callback(error ?? new Error("No address"), "");
      if (!addresses.every(({ address }) => isAllowed(address))) return callback(blocked(), "");
      if (options.all) return callback(null, addresses);
      callback(null, first.address, first.family);
    });
  };
}

function unpacked(response: IncomingMessage): Readable {
  const encoding = response.headers["content-encoding"]?.toLowerCase();
  const unpacker =
    encoding === "gzip"
      ? createGunzip()
      : encoding === "br"
        ? createBrotliDecompress()
        : encoding === "deflate"
          ? createInflate()
          : null;
  if (!unpacker) return response;
  response.on("error", (error) => unpacker.destroy(error));
  return response.pipe(unpacker);
}

/** Counts bytes after unpacking, so a small file that unpacks to a huge one is cut short too. */
async function readLimited(stream: Readable): Promise<Buffer> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of stream as AsyncIterable<Buffer>) {
    chunks.push(chunk);
    size += chunk.length;
    if (size >= MAX_BYTES) break;
  }
  return Buffer.concat(chunks).subarray(0, MAX_BYTES);
}

function decode(body: Buffer, contentType: string): string {
  const declared =
    /charset=["']?([\w-]+)/i.exec(contentType) ??
    /<meta[^>]{0,200}charset=["']?([\w-]+)/i.exec(body.subarray(0, 2_048).toString("latin1"));
  try {
    return new TextDecoder(declared?.[1] ?? "utf-8").decode(body);
  } catch {
    return new TextDecoder().decode(body);
  }
}

const HIDDEN = new Set(["script", "style", "noscript", "template", "svg", "iframe"]);
const INLINE = new Set(["a", "abbr", "b", "em", "i", "mark", "small", "span", "strong", "sub"]);
const DESCRIPTIONS = new Set(["description", "og:site_name", "og:title", "og:description"]);

/** The words a visitor sees, one block per line, with the page's own description first. */
export function pageText(html: string): string {
  const described: string[] = [];
  const blocks: string[] = [""];
  let hiddenDepth = 0;

  const parser = new Parser({
    onopentag(name, attributes) {
      if (HIDDEN.has(name)) hiddenDepth += 1;
      if (!INLINE.has(name)) blocks.push("");
      const key = (attributes.name ?? attributes.property ?? "").toLowerCase();
      if (name === "meta" && DESCRIPTIONS.has(key)) described.push(attributes.content ?? "");
    },
    ontext(text) {
      if (hiddenDepth === 0) blocks[blocks.length - 1] += text;
    },
    onclosetag(name) {
      if (HIDDEN.has(name)) hiddenDepth -= 1;
      if (!INLINE.has(name)) blocks.push("");
    },
  });
  parser.end(html);

  const tidy = (line: string) => line.replace(/\s+/g, " ").trim();
  const [title = "", ...rest] = blocks.map(tidy).filter(Boolean);
  const lines = new Set([title, ...described.map(tidy), ...rest].filter(Boolean));
  return [...lines].join("\n").slice(0, MAX_TEXT);
}
