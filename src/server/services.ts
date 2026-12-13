import "server-only";
import type { Services } from "./audit-runner";
import { callSupabase } from "./database";
import { adminEnv, limitsEnv, openaiEnv, paidModelsEnv, siteEnv, stripeEnv } from "./env";
import { createStripePayments } from "./payments/stripe";
import type { Payments } from "./payments/types";
import { createClaude } from "./providers/anthropic";
import { createGemini } from "./providers/google";
import { createOpenAi } from "./providers/openai";
import type { ModelProvider } from "./providers/types";

export type AppServices = Services & {
  hashSecret: string;
  dailyBudget: number;
  /** Opens the costs page. Not set means there is no such page. */
  adminToken: string | undefined;
  payments: Payments;
};

let real: AppServices | undefined;
let stripe: Payments | undefined;
let paidModels: readonly ModelProvider[] | undefined;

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
    providers: (full) => (full ? [chatgpt, ...paidOnly()] : [chatgpt]),
    hashSecret: HASH_SECRET,
    dailyBudget: DAILY_BUDGET_USD,
    // Read when asked for, so a bad value breaks the costs page and nothing else.
    get adminToken() {
      return adminEnv().ADMIN_TOKEN;
    },
    // Read on first use, so free reports work before payments are set up.
    get payments() {
      // Nothing is sold that this server could not deliver.
      paidOnly();
      return (stripe ??= stripePayments());
    },
  };
  return real;
}

function paidOnly(): readonly ModelProvider[] {
  if (paidModels) return paidModels;
  const { ANTHROPIC_API_KEY, GEMINI_API_KEY } = paidModelsEnv();
  paidModels = [
    createClaude({ apiKey: ANTHROPIC_API_KEY }),
    createGemini({ apiKey: GEMINI_API_KEY }),
  ];
  return paidModels;
}

function stripePayments(): Payments {
  const env = stripeEnv();
  return createStripePayments({
    secretKey: env.STRIPE_SECRET_KEY,
    webhookSecret: env.STRIPE_WEBHOOK_SECRET,
    prices: { report: env.STRIPE_PRICE_REPORT, tracker: env.STRIPE_PRICE_TRACKER },
    siteUrl: new URL(siteEnv().NEXT_PUBLIC_SITE_URL).origin,
  });
}
