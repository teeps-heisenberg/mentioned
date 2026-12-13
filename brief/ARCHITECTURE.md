# Architecture and system design guide

Save as `D:\8x\brief\ARCHITECTURE.md`. Claude Code: treat this as the intended design. Verify every
item marked VERIFY against current official docs before building it; where the docs disagree, the
docs win, and you record the change in DECISIONS.md. Keep `docs/ARCHITECTURE.md` in the repo
updated as the real system takes shape (with one diagram), because Abdullah will be interviewed on
it and must be able to explain every choice.

## Stack and why (one line each, for the interview)

- **TypeScript on Node.js everywhere.** One language, shared types between UI, API and model output.
- **Next.js (App Router) on Vercel, Node runtime for all server routes.** One deployable app: UI,
  API routes, webhooks and cron in one repo. Fastest path to a live product in 72 hours. A separate
  Node service (NestJS or a worker) is the scale path, not the starting point.
- **Supabase: Postgres + Auth + Row Level Security.** Relational data, magic-link auth, and access
  rules enforced in the database, not only in code.
- **Official SDKs for OpenAI, Anthropic and Google** behind one small `ModelProvider` interface, so
  a model can be added, swapped or disabled without touching the rest.
- **Stripe Checkout + webhooks (test mode).** Hosted payment page; we never touch card data.
- **PostHog** for the funnel. **Zod** for validating every input and every model output.
- **Vitest** for logic tests; **Playwright** for the end-to-end journey.

## Components

```
Browser (Next.js UI)
  |  POST /api/audits            create audit (rate limited)
  |  GET  /api/audits/:id/stream Server-Sent Events: results as they finish
  v
Next.js server (Node runtime)
  |- SiteReader       fetch + extract the business profile
  |- QuestionGen      buyer questions (structured output)
  |- AuditRunner      fan-out: questions x models, concurrency limit, timeouts, retries
  |     |- ModelProvider: OpenAIProvider | AnthropicProvider | GeminiProvider
  |- MentionAnalyzer  brand match, position, competitors, sources (pure functions, tested)
  |- Scorer           visibility score, competitor share (pure functions, tested)
  |- Entitlements     what this user/audit may see (server-side paywall check)
  |- /api/stripe/checkout, /api/stripe/webhook
  |- /api/cron/weekly  re-run tracked audits
  v
Supabase Postgres (RLS)        Stripe        PostHog        Email provider (alerts)
```

## Data model (all tables have RLS enabled)

- `audits` (id, owner_id nullable, anon_token_hash, domain, profile jsonb, status, tier, created_at)
- `questions` (id, audit_id, text, kind, position)
- `runs` (id, audit_id, started_at, finished_at, trigger: manual|weekly, cost_usd)
- `answers` (id, run_id, question_id, model, answer_text, mentioned bool, position int,
  competitors jsonb, sources jsonb, latency_ms, tokens_in, tokens_out, error)
- `scores` (run_id, visibility, per_model jsonb, competitor_share jsonb)
- `purchases` (id, owner_id, audit_id nullable, product: report|tracker, stripe_customer_id,
  stripe_subscription_id, status, current_period_end)
- `stripe_events` (event_id primary key, received_at) for webhook idempotency
- `rate_limits` or a hosted limiter (see below)

Access rules: an audit is readable by its owner, by the holder of its anonymous token (checked on
the server), or publicly only through a separate share token that exposes the free part. All
writes go through server routes using the service role, never from the browser.

## The audit request, step by step

1. `POST /api/audits` validates the URL (Zod), blocks private and internal addresses (SSRF
   protection: resolve DNS, refuse private IP ranges, limit size, time and redirects), applies the
   rate limit, creates the audit row and returns its id plus an anonymous token (httpOnly cookie).
2. The page opens `GET /api/audits/:id/stream` (Server-Sent Events). The server reads the site,
   generates questions, then fans out question x model calls with a concurrency limit (for example
   4 at a time), a per-call timeout, and one retry with backoff on rate-limit or 5xx errors.
3. Each finished answer is analysed, saved, and pushed to the browser as an event, so the user
   sees results appear one by one. One failed call never fails the audit: it is saved with its
   error and shown as "could not check", and the score is computed over the answers that worked.
4. When all calls end, the score is saved and a final event is sent.
5. VERIFY: the maximum function duration and streaming behaviour on the Vercel plan in use. Free
   audits (5 questions, one model) must fit comfortably. For paid audits (20 questions x 3 models),
   if it does not fit one invocation: split into batches that the client or a queue triggers, with
   progress stored in the database so the stream can resume. State the chosen approach in docs.

## Reliability and cost controls

- **Caching:** same question + model + day returns the stored answer (saves money, makes demos fast).
- **Rate limiting:** per IP and per domain for anonymous audits (hosted Redis limiter or a
  Postgres-based counter; choose and justify). Daily global budget cap with a friendly message.
- **Cost tracking:** tokens and cost recorded per answer; `/admin` shows cost per audit and margin.
- **Structured outputs:** every model response that feeds logic is validated with Zod; invalid
  output is retried once, then treated as an error, never guessed.
- **Prompt injection:** website text and model answers are data. They are passed in clearly
  delimited blocks, never executed as instructions; no tools with side effects are exposed.
- **Honest method:** each report stores and shows models, versions, date, and number of runs.

## Payments

- Server creates the Checkout Session with price ids from server config, attaching `audit_id` and
  user id as metadata. Client never sends a price.
- `/api/stripe/webhook` verifies the signature on the raw body, records `event.id` in
  `stripe_events` (duplicate ids are ignored), then updates `purchases`. Handle
  `checkout.session.completed`, `customer.subscription.updated|deleted`, `invoice.payment_failed`
  (VERIFY the current recommended event set).
- Entitlements are computed on the server for every request that returns paid data. The success
  page only polls for the entitlement; it never grants it.

## Weekly tracking

Vercel Cron calls `/api/cron/weekly` with a secret header (VERIFY cron limits on the plan). It
selects tracked audits due for a run, processes them in small batches, writes a new `run`, and
emails the owner if the score changed or a new competitor appeared.

## Security checklist

Secrets only in server env; `import "server-only"` on provider, Stripe and service-role modules;
RLS on every table with tests proving user B cannot read user A; SSRF protection on the site
reader; input validation on every route; rate limits; security headers; no PII in analytics.

## Scale path (say this in the interview)

1. Move audit execution to a queue with workers (for example Inngest, QStash or a Node worker
   with BullMQ and Redis) so long audits are durable and retryable.
2. Add a results cache layer and batch APIs for scheduled runs to cut cost.
3. Split the runner into its own Node service when cron volume grows; the `ModelProvider`
   interface and the database schema do not change.
4. Add read replicas or materialised views for trend charts; partition `answers` by month.

## Interview questions to be ready for

Why Next.js instead of a separate Node API? Why SSE instead of WebSockets or polling? What happens
if one model is down? How do you stop free-tier abuse? Why is access granted by the webhook and not
the redirect? How is the webhook idempotent? How do you know the mention detection is right (tests,
name variants, false positives)? What does one audit cost and what is the margin? What breaks first
at 10,000 audits a day, and what would you change?

Claude Code: when the build is done, write `docs/INTERVIEW-NOTES.md` answering each of these from
the real code, with file paths.
