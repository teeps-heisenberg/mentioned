import "server-only";
import { isFinished, type ReportView } from "@/lib/report-view";
import { logger } from "./logger";

const LOOK_EVERY_MS = 700;
const OFFER_HELP_EVERY_MS = 5_000;
const KEEP_OPEN_EVERY_MS = 15_000;
/** Closed by us before the platform's 300 s limit. The browser reconnects by itself. */
const CLOSE_AFTER_MS = 280_000;
/**
 * No new question is asked after this, however often work is offered. What is in flight then still
 * has a minute to be saved before the platform ends the request.
 */
const WORK_FOR_MS = 240_000;

type Options = {
  load: () => Promise<ReportView | null>;
  /** Does waiting work if nobody else is, for at most this long. Must never throw. */
  work: (leftMs: number) => Promise<void>;
  requestId: string;
  lookEveryMs?: number;
};

/**
 * Sends the whole report each time it changes, read from the database. So a page that reconnects,
 * a second tab and a friend with the link all see the same thing, whoever is doing the work.
 */
export function reportStream({ load, work, requestId, lookEveryMs = LOOK_EVERY_MS }: Options) {
  const encoder = new TextEncoder();
  let closed = false;

  return new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (text: string) => {
        if (!closed) controller.enqueue(encoder.encode(text));
      };
      // Safari shows nothing until it has received about 1 kB.
      send(`:${" ".repeat(1_024)}\n\n`);

      const opened = performance.now();
      let lastSent = "";
      let lastWrite = opened;
      let nextOffer = opened;
      let working = false;

      try {
        while (!closed && performance.now() - opened < CLOSE_AFTER_MS) {
          const view = await load();
          if (!view) break;

          const data = JSON.stringify(view);
          const now = performance.now();
          if (data !== lastSent) {
            send(`event: report\ndata: ${data}\n\n`);
            lastSent = data;
            lastWrite = now;
          } else if (now - lastWrite > KEEP_OPEN_EVERY_MS) {
            send(": still here\n\n");
            lastWrite = now;
          }
          if (isFinished(view.status)) {
            send("event: end\ndata: {}\n\n");
            break;
          }

          const left = WORK_FOR_MS - (now - opened);
          if (!working && now >= nextOffer && left > 0) {
            working = true;
            nextOffer = now + OFFER_HELP_EVERY_MS;
            void work(left).finally(() => {
              working = false;
            });
          }
          await new Promise((resolve) => setTimeout(resolve, lookEveryMs));
        }
      } catch (error) {
        // Closing is enough: the browser reconnects, and gives up after a few failures.
        logger.error("report_stream_failed", { requestId, error });
      }
      if (!closed) {
        closed = true;
        controller.close();
      }
    },
    cancel() {
      closed = true;
    },
  });
}
