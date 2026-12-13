import "server-only";
import { z } from "zod";
import { AppError } from "./errors";
import { logger } from "./logger";

type RouteContext = { params: Promise<unknown> };

type RouteOptions<Params, Body> = {
  params?: z.ZodType<Params>;
  body?: z.ZodType<Body>;
  /** Off only for callers that prove themselves another way, such as a signed webhook. */
  checkOrigin?: boolean;
};

type RouteInput<Params, Body> = {
  request: Request;
  requestId: string;
  params: Params;
  body: Body;
};

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * The one way to write an API route: checks the origin, parses input, runs the handler, and
 * turns anything thrown into `{ error: { code, message, requestId } }` without leaking detail.
 */
export function route<Params = undefined, Body = undefined>(
  options: RouteOptions<Params, Body>,
  handler: (input: RouteInput<Params, Body>) => Promise<Response>,
) {
  return async (request: Request, context: RouteContext): Promise<Response> => {
    const requestId = crypto.randomUUID();
    try {
      if (options.checkOrigin !== false) assertSameOrigin(request);
      const params = options.params
        ? parseInput(options.params, await context.params)
        : (undefined as Params);
      const body = options.body
        ? parseInput(options.body, await readJson(request))
        : (undefined as Body);
      return await handler({ request, requestId, params, body });
    } catch (error) {
      return errorResponse(error, request, requestId);
    }
  };
}

/** A browser always sends Origin on a cross-site write, so a mismatch or a gap is refused. */
function assertSameOrigin(request: Request) {
  if (SAFE_METHODS.has(request.method)) return;
  const origin = request.headers.get("origin");
  const host = request.headers.get("host") ?? new URL(request.url).host;
  if (!origin || !URL.canParse(origin) || new URL(origin).host !== host) {
    throw new AppError("forbidden_origin", "This request did not come from our site.");
  }
}

async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch (cause) {
    throw new AppError("invalid_input", "We could not read that request.", { cause });
  }
}

function parseInput<T>(schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value);
  if (result.success) return result.data;
  throw new AppError("invalid_input", "Some of the details sent were not valid.", {
    cause: result.error,
  });
}

function errorResponse(error: unknown, request: Request, requestId: string): Response {
  const known = error instanceof AppError;
  const appError = known
    ? error
    : new AppError("internal", "Something went wrong on our side. Please try again.");
  const { code, status, message } = appError;

  const log = status >= 500 ? logger.error : logger.warn;
  log("request_failed", {
    requestId,
    code,
    status,
    method: request.method,
    path: new URL(request.url).pathname,
    // A plain 4xx needs no stack trace; anything else does.
    ...(status >= 500 ? { error } : {}),
  });

  return Response.json({ error: { code, message, requestId } }, { status });
}
