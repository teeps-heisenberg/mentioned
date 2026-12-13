/**
 * The id Next.js gives an error thrown on the server. It matches the server log line, so the
 * user can quote it to us. Errors thrown in the browser have none.
 */
export function errorReference(error: unknown): string | null {
  if (!(error instanceof Error) || !("digest" in error)) return null;
  return typeof error.digest === "string" ? error.digest : null;
}
