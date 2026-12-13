import "server-only";
import type { Services } from "./audit-runner";
import { callSupabase } from "./database";
import { limitsEnv, openaiEnv } from "./env";
import { createOpenAi } from "./providers/openai";

export type AppServices = Services & { hashSecret: string; dailyBudget: number };

let real: AppServices | undefined;

/** The database, the assistants and the limits this server runs with. */
export async function appServices(): Promise<AppServices> {
  // Next.js replaces NODE_ENV while building, so a production build has no demo code in it.
  if (process.env.NODE_ENV === "development" && process.env.MENTIONED_DEMO === "1") {
    const { demoServices } = await import("./demo");
    return demoServices();
  }
  if (real) return real;
  const { HASH_SECRET, DAILY_BUDGET_USD } = limitsEnv();
  const { chatgpt, reader } = createOpenAi({ apiKey: openaiEnv().OPENAI_API_KEY });
  real = {
    call: callSupabase,
    reader,
    providers: [chatgpt],
    hashSecret: HASH_SECRET,
    dailyBudget: DAILY_BUDGET_USD,
  };
  return real;
}
