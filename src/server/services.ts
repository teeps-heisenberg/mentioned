import "server-only";
import type { Services } from "./audit-runner";
import { callSupabase } from "./database";
import { limitsEnv, openaiEnv, siteEnv, stripeEnv } from "./env";
import { createStripePayments } from "./payments/stripe";
import type { Payments } from "./payments/types";
import { createOpenAi } from "./providers/openai";

export type AppServices = Services & {
  hashSecret: string;
  dailyBudget: number;
  payments: Payments;
};

let real: AppServices | undefined;
let stripe: Payments | undefined;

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
    // Read on first use, so free reports work before payments are set up.
    get payments() {
      return (stripe ??= stripePayments());
    },
  };
  return real;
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
