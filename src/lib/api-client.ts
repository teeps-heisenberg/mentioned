import { z } from "zod";

const failed = z.object({ error: z.object({ message: z.string().min(1) }) });

export type ApiResult<T> = { ok: true; data: T } | { ok: false; message: string };

/** Sends JSON to our own API. Always comes back with data or with words to show the reader. */
export async function postJson<T>(
  path: string,
  body: unknown,
  schema: z.ZodType<T>,
): Promise<ApiResult<T>> {
  let response: Response;
  try {
    response = await fetch(path, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    return { ok: false, message: "We could not reach our server. Check your connection and try again." };
  }
  const json: unknown = await response.json().catch(() => null);
  const data = schema.safeParse(json);
  if (response.ok && data.success) return { ok: true, data: data.data };
  const problem = failed.safeParse(json);
  return {
    ok: false,
    message: problem.success
      ? problem.data.error.message
      : "Something went wrong on our side. Please try again.",
  };
}
