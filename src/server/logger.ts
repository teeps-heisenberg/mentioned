import "server-only";

type Level = "info" | "warn" | "error";

/**
 * Fields allowed in a log line. Deliberately a closed list: no emails, IPs, tokens, keys or
 * page text can be logged without changing this type in review.
 */
type LogFields = {
  requestId?: string;
  auditId?: string;
  code?: string;
  status?: number;
  method?: string;
  path?: string;
  model?: string;
  durationMs?: number;
  costUsd?: number;
  attempt?: number;
  count?: number;
  /** Payment records that were not the same as Stripe's. */
  corrected?: number;
  names?: string[];
  /** The kind of payment event and what became of it. */
  payment?: { type: string; status: string; result: string };
  analyticsEvent?: string;
  error?: unknown;
};

function describeError(error: unknown) {
  if (!(error instanceof Error)) return { name: "NonError", message: String(error) };
  const cause: unknown = error.cause;
  return {
    name: error.name,
    message: error.message,
    stack: error.stack,
    ...(cause instanceof Error ? { cause: { name: cause.name, message: cause.message } } : {}),
  };
}

function write(level: Level, event: string, { error, ...fields }: LogFields = {}) {
  const line = JSON.stringify({
    time: new Date().toISOString(),
    level,
    event,
    ...fields,
    ...(error === undefined ? {} : { error: describeError(error) }),
  });
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.log(line);
}

/** One JSON line per event, so logs can be searched by request id or audit id. */
export const logger = {
  info: (event: string, fields?: LogFields) => write("info", event, fields),
  warn: (event: string, fields?: LogFields) => write("warn", event, fields),
  error: (event: string, fields?: LogFields) => write("error", event, fields),
};
