import { createServer, type RequestListener, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { gzipSync } from "node:zlib";
import { afterEach, describe, expect, it } from "vitest";
import { AppError } from "./errors";
import { fetchPage, openPage, pageText, type OpenedPage } from "./fetch-page";

const signal = () => AbortSignal.timeout(3_000);

let server: Server | undefined;
afterEach(() => {
  server?.closeAllConnections();
  server?.close();
});

/** A real server on this machine, which is exactly what must never be reachable. */
async function listen(handler: RequestListener): Promise<string> {
  server = createServer(handler);
  await new Promise<void>((resolve) => server?.listen(0, "127.0.0.1", resolve));
  return `http://localhost:${(server.address() as AddressInfo).port}/`;
}

const html = (body: string, headers: Record<string, string> = {}): OpenedPage => ({
  status: 200,
  headers: { "content-type": "text/html", ...headers },
  body: Buffer.from(body),
});
const redirect = (location: string): OpenedPage => ({
  status: 302,
  headers: { location },
  body: Buffer.alloc(0),
});

/** Serves fixed pages by address and remembers what was asked for. */
function web(pages: Record<string, OpenedPage>) {
  const visited: string[] = [];
  const open = async (url: string) => {
    visited.push(url);
    const page = pages[url];
    if (!page) throw new Error(`Nothing at ${url}`);
    return page;
  };
  return { open, visited };
}

describe("a connection that stalls", () => {
  const ADDRESS = "https://acme.com/";
  const stalls = (tries: number) => {
    let count = 0;
    const open = (_: string, signal: AbortSignal) => {
      count += 1;
      if (count > tries) return Promise.resolve(html("<p>We sell boats"));
      return new Promise<OpenedPage>((_, reject) =>
        signal.addEventListener("abort", () => reject(new Error("aborted"))),
      );
    };
    return { open, count: () => count };
  };

  it("is given up early and tried once more", async () => {
    const { open, count } = stalls(1);
    const text = await fetchPage(ADDRESS, { signal: signal(), open, firstTryMs: 30 });
    expect(text).toBe("We sell boats");
    expect(count()).toBe(2);
  });

  it("is not tried a third time", async () => {
    const { open, count } = stalls(9);
    const read = fetchPage(ADDRESS, { signal: AbortSignal.timeout(120), open, firstTryMs: 30 });
    await expect(read).rejects.toMatchObject({ code: "site_unreachable" });
    expect(count()).toBe(2);
  });

  it("is not tried again for a private address or once the time is up", async () => {
    let count = 0;
    const refused = async () => {
      count += 1;
      throw new AppError("blocked_address", "No");
    };
    await expect(fetchPage(ADDRESS, { signal: signal(), open: refused })).rejects.toMatchObject({
      code: "blocked_address",
    });
    expect(count).toBe(1);

    const late = stalls(9);
    const read = fetchPage(ADDRESS, { signal: AbortSignal.timeout(30), open: late.open });
    await expect(read).rejects.toMatchObject({ code: "site_unreachable" });
    expect(late.count()).toBe(1);
  });
});

describe("openPage", () => {
  it("refuses a name that points at a private address, before connecting", async () => {
    let hits = 0;
    const url = await listen((_, response) => {
      hits += 1;
      response.end("secret");
    });
    await expect(openPage(url, signal())).rejects.toMatchObject({ code: "blocked_address" });
    await expect(openPage(url.replace("localhost", "127.0.0.1"), signal())).rejects.toMatchObject({
      code: "blocked_address",
    });
    expect(hits).toBe(0);
  });

  it("unpacks a compressed page and stops at the size limit", async () => {
    const url = await listen((_, response) => {
      response.setHeader("content-encoding", "gzip");
      response.end(gzipSync("a".repeat(5_000_000)));
    });
    const page = await openPage(url, signal(), () => true);
    expect(page.body.length).toBe(1_000_000);
  });

  it("stops at the deadline when a page never finishes", async () => {
    const url = await listen((_, response) => {
      response.write("<p>slow");
    });
    await expect(openPage(url, AbortSignal.timeout(150), () => true)).rejects.toThrow();
  });
});

describe("fetchPage", () => {
  it("follows a redirect and returns the page", async () => {
    const { open } = web({
      "https://example.com/": redirect("https://www.example.com/en"),
      "https://www.example.com/en": html("<p>Hello</p>"),
    });
    expect(await fetchPage("https://example.com/", { signal: signal(), open })).toContain("Hello");
  });

  it.each([
    "http://127.0.0.1/",
    "http://169.254.169.254/latest/meta-data",
    "http://localhost/",
    "file:///etc/passwd",
    "http://example.com:8080/",
  ])("does not follow a redirect to %s", async (target) => {
    const { open, visited } = web({ "https://example.com/": redirect(target) });
    await expect(
      fetchPage("https://example.com/", { signal: signal(), open }),
    ).rejects.toMatchObject({ code: expect.stringMatching(/blocked_address|site_unreachable/) });
    expect(visited).toEqual(["https://example.com/"]);
  });

  it("gives up after three redirects", async () => {
    const { open, visited } = web({ "https://example.com/": redirect("https://example.com/") });
    await expect(
      fetchPage("https://example.com/", { signal: signal(), open }),
    ).rejects.toMatchObject({ code: "site_unreachable" });
    expect(visited).toHaveLength(4);
  });

  it.each([
    ["an error page", { ...html("<p>No</p>"), status: 403 }],
    ["a file that is not a page", html("%PDF", { "content-type": "application/pdf" })],
  ])("cannot use %s", async (_, page) => {
    const { open } = web({ "https://example.com/": page });
    await expect(
      fetchPage("https://example.com/", { signal: signal(), open }),
    ).rejects.toMatchObject({ code: "site_unreachable" });
  });

  it("reads a page in an older character set", async () => {
    const page = {
      ...html("", { "content-type": "text/html; charset=iso-8859-1" }),
      body: Buffer.from("<p>Caf\xe9</p>", "latin1"),
    };
    const { open } = web({ "https://example.com/": page });
    expect(await fetchPage("https://example.com/", { signal: signal(), open })).toContain("Café");
  });
});

describe("pageText", () => {
  it("keeps the words people see and the description, and drops code", () => {
    const text = pageText(`
      <html><head><title>Acme &amp; Co</title>
      <meta name="description" content="Tools for builders">
      <meta property="og:site_name" content="Acme">
      <style>p { color: red }</style><script>var secret = "<p>no</p>"</script></head>
      <body><h1>Build<br>faster</h1><p>For   small firms</p>
      <noscript>Turn on scripts</noscript><svg><text>icon</text></svg></body></html>`);
    expect(text).toBe(
      ["Acme & Co", "Tools for builders", "Acme", "Build", "faster", "For small firms"].join("\n"),
    );
  });

  it("is quick on a page built to be slow to read", () => {
    const started = performance.now();
    pageText("<script".repeat(150_000));
    expect(performance.now() - started).toBeLessThan(1_000);
  });

  it("limits how much is passed on", () => {
    expect(pageText(`<p>${"word ".repeat(50_000)}</p>`).length).toBeLessThanOrEqual(12_000);
  });
});
