import { describe, expect, it, vi } from "vitest";
import type { ReportView } from "@/lib/report-view";
import { reportStream } from "./report-stream";

const view = (status: ReportView["status"]) => ({ status }) as ReportView;
const options = { requestId: "r", lookEveryMs: 1 };

async function read(stream: ReadableStream<Uint8Array>) {
  const text = await new Response(stream).text();
  return text.split("\n\n").filter((part) => part.startsWith("event:"));
}

describe("reportStream", () => {
  it("sends each change once, then says it is done", async () => {
    const states = [view("reading"), view("reading"), view("running"), view("done")];
    const load = async () => states.shift() ?? null;
    const events = await read(reportStream({ load, work: async () => {}, ...options }));
    expect(events).toEqual([
      'event: report\ndata: {"status":"reading"}',
      'event: report\ndata: {"status":"running"}',
      'event: report\ndata: {"status":"done"}',
      "event: end\ndata: {}",
    ]);
  });

  it("starts no work for a finished report", async () => {
    const work = vi.fn(async () => {});
    await read(reportStream({ load: async () => view("done"), work, ...options }));
    expect(work).not.toHaveBeenCalled();
  });

  it("closes without an end event when the database fails, so the page reconnects", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const load = async () => Promise.reject(new Error("down"));
    expect(await read(reportStream({ load, work: async () => {}, ...options }))).toEqual([]);
  });

  it("gives work only the time that this request has left", async () => {
    vi.useFakeTimers();
    try {
      const given: number[] = [];
      const work = async (leftMs: number) => {
        given.push(leftMs);
        await new Promise((resolve) => setTimeout(resolve, leftMs + 1_000));
      };
      const load = async () => view("running");
      const done = read(reportStream({ load, work, requestId: "r", lookEveryMs: 1_000 }));
      await vi.advanceTimersByTimeAsync(300_000);
      await done;
      expect(given).toEqual([240_000]);
    } finally {
      vi.useRealTimers();
    }
  });

  it("offers what is left when the first worker stops early", async () => {
    vi.useFakeTimers();
    try {
      const work = vi.fn(async () => {});
      const load = async () => view("running");
      const done = read(reportStream({ load, work, requestId: "r", lookEveryMs: 1_000 }));
      await vi.advanceTimersByTimeAsync(300_000);
      await done;
      const given = work.mock.calls.map((args: unknown[]) => Number(args[0]));
      expect(given.length).toBeGreaterThan(10);
      expect(Math.min(...given)).toBeGreaterThan(0);
      expect(given.at(-1)).toBeLessThan(10_000);
    } finally {
      vi.useRealTimers();
    }
  });

  it("stops looking when the reader leaves", async () => {
    const load = vi.fn(async () => view("running"));
    const stream = reportStream({ load, work: async () => {}, ...options });
    const reader = stream.getReader();
    await reader.read();
    await reader.cancel();
    await new Promise((resolve) => setTimeout(resolve, 20));
    const calls = load.mock.calls.length;
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(load.mock.calls.length).toBe(calls);
  });
});
