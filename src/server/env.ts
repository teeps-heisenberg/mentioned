import "server-only";
import { z } from "zod";

/** Thrown when configuration is missing or malformed. Carries names only, never values. */
export class EnvError extends Error {
  readonly names: string[];

  constructor(names: string[]) {
    super(`Missing or invalid environment variables: ${names.join(", ")}`);
    this.name = "EnvError";
    this.names = names;
  }
}

export function parseEnv<T extends z.ZodObject>(
  schema: T,
  source: Record<string, string | undefined>,
): z.infer<T> {
  const result = schema.safeParse(source);
  if (result.success) return result.data;
  throw new EnvError([...new Set(result.error.issues.map((issue) => String(issue.path[0])))]);
}

/** Reads and checks a group of variables on first use, then remembers the result. */
function lazyEnv<T extends z.ZodObject>(schema: T): () => z.infer<T> {
  let cached: z.infer<T> | undefined;
  return () => (cached ??= parseEnv(schema, process.env));
}

/**
 * One group per service, checked when that service is first used. A build or a page that does
 * not touch a service must not need its keys. Groups are added by the step that needs them.
 */
export const siteEnv = lazyEnv(z.object({ NEXT_PUBLIC_SITE_URL: z.url() }));

export const supabaseEnv = lazyEnv(
  z.object({
    NEXT_PUBLIC_SUPABASE_URL: z.url(),
    SUPABASE_SECRET_KEY: z.string().min(1),
  }),
);

export const openaiEnv = lazyEnv(z.object({ OPENAI_API_KEY: z.string().min(1) }));

/** The two assistants that only a paid report asks. */
export const paidModelsEnv = lazyEnv(
  z.object({ ANTHROPIC_API_KEY: z.string().min(1), GEMINI_API_KEY: z.string().min(1) }),
);

/** Only test keys are accepted, so a live key put here by mistake can never take real money. */
export const stripeEnv = lazyEnv(
  z.object({
    STRIPE_SECRET_KEY: z.string().regex(/^(sk|rk)_test_/),
    STRIPE_WEBHOOK_SECRET: z.string().startsWith("whsec_"),
    STRIPE_PRICE_REPORT: z.string().startsWith("price_"),
    STRIPE_PRICE_TRACKER: z.string().startsWith("price_"),
  }),
);

/** What the daily call has to say to be let in. */
export const cronEnv = lazyEnv(z.object({ CRON_SECRET: z.string().min(16) }));

/** Opens the costs page. Without it there is no such page, so it may be left empty. */
export const adminEnv = lazyEnv(
  z.object({
    ADMIN_TOKEN: z.preprocess((value) => value || undefined, z.string().min(16).optional()),
  }),
);

/** Limits and the key for hashing visitor details. */
export const limitsEnv = lazyEnv(
  z.object({
    HASH_SECRET: z.string().min(32),
    DAILY_BUDGET_USD: z.coerce.number().positive(),
  }),
);
