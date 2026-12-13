import "server-only";

/** Every error code the API can answer with, and the HTTP status that goes with it. */
const STATUS = {
  invalid_input: 400,
  invalid_url: 400,
  blocked_address: 400,
  payment_unverified: 400,
  unauthorized: 401,
  forbidden_origin: 403,
  not_entitled: 403,
  not_found: 404,
  not_ready: 409,
  already_bought: 409,
  site_unreachable: 422,
  rate_limited: 429,
  internal: 500,
  provider_failed: 502,
  budget_reached: 503,
} as const;

export type ErrorCode = keyof typeof STATUS;

/**
 * An error we expected and can explain. `message` is shown to the user, so it must be plain
 * English and must not carry provider, database or stack detail. Put that in `cause`.
 */
export class AppError extends Error {
  readonly code: ErrorCode;
  readonly status: number;

  constructor(code: ErrorCode, message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = "AppError";
    this.code = code;
    this.status = STATUS[code];
  }
}
