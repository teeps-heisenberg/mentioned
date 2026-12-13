"use client";

import { useEffect, useState } from "react";
import { isFinished, reportViewSchema, type ReportView } from "@/lib/report-view";

const MAX_FAILURES = 3;

/**
 * Keeps a report up to date while it is being made. Reconnects by itself, waiting longer each
 * time, and after three failures in a row says so instead of trying for ever.
 */
export function useLiveReport(initial: ReportView) {
  const [view, setView] = useState(initial);
  const [lost, setLost] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const finished = isFinished(view.status);
  const { publicId } = initial;

  useEffect(() => {
    if (finished) return;
    let failures = 0;
    let source: EventSource | undefined;
    let retry: ReturnType<typeof setTimeout> | undefined;

    function connect() {
      const stream = new EventSource(`/api/audits/${publicId}/stream`);
      source = stream;
      stream.addEventListener("report", (event: MessageEvent<string>) => {
        const next = reportViewSchema.safeParse(JSON.parse(event.data));
        if (!next.success) return;
        failures = 0;
        setView(next.data);
      });
      stream.addEventListener("end", () => stream.close());
      stream.onerror = () => {
        stream.close();
        failures += 1;
        if (failures >= MAX_FAILURES) setLost(true);
        else retry = setTimeout(connect, 1_000 * 2 ** failures);
      };
    }

    connect();
    return () => {
      clearTimeout(retry);
      source?.close();
    };
  }, [publicId, finished, attempt]);

  return {
    view,
    lost,
    reconnect() {
      setLost(false);
      setAttempt((count) => count + 1);
    },
    /** Shows the report as started over, until the first news from the server. */
    restarted(described: boolean) {
      setView((current) => ({
        ...current,
        status: "reading",
        described: current.described || described,
        profile: null,
        problem: null,
        canDescribe: false,
        canRetry: false,
        questions: [],
        score: null,
      }));
      setLost(false);
      setAttempt((count) => count + 1);
    },
  };
}
