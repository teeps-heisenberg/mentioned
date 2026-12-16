# PLAN: Mentioned (working name)

- **Assessment:** 8x Play Engineer, "Build and monetise your own product"
- **Started:** Sun 13 Dec 2026, morning PKT
- **Clock:** Abdullah said on 13 Dec to stop planning around the 72-hour window. We build in
  priority order for as long as we can, and the bar is quality: brilliant UX and design first.
  The order of the steps still matters, because whatever is live when he submits is the product.
- **Status:** planning done, visual direction chosen. Next: `/8x-build` from step 1.

Sources read in full for this plan: `CLAUDE.md`, `brief/BRIEF.md`, `brief/PRODUCT-SPEC.md`,
`brief/ARCHITECTURE.md`, `brief/DESIGN.md`, `SETUP.md`, all five skills, the guard hook and
`scripts/guard-secrets.sh`. No images or PDFs came with the brief.

## Brief checklist

Deliverables (from `brief/BRIEF.md`):

- [ ] Live product link that 8x can try themselves (works for a stranger, including the paid path)
- [ ] Code repository link
- [ ] Loom walkthrough, 5 to 10 minutes, camera on, voiceover, opens without requesting access:
      walk through as a new user, show where and how it makes money, explain key decisions and
      what I would build next
- [ ] A note in my own words covering all four of:
  - [ ] The idea: what it is, who it is for, why now
  - [ ] The user journey: first open to the moment of value
  - [ ] Monetisation: pricing, where the paywall sits, why users will pay
  - [ ] Getting the first 100 paying users
- [ ] Files (optional): not planned

Requirements and judging criteria:

- [ ] The idea taps into something gaining real momentum right now (evidence with dates in `DECISIONS.md`)
- [ ] A working version, web app, any stack
- [ ] **Judged first: clear, polished UX.** A first-time user understands the product and gets
      value within the first minute, without instructions
- [ ] Onboarding, the core flow and the moment of value are each thought through
- [ ] Fewer features done well (the cut line below is part of the product)
- [ ] **Judged first: a clear path to money.** Monetisation is built into the product
- [ ] It is obvious where and why a user pays and what they get
- [ ] A working checkout (Stripe test mode) as the strong plus
- [ ] Code quality, product judgement, amount done in the time
- [ ] "Make it your own": show what I changed, what I cut and how it is better to use
      (the keep / change / cut / add table in `DECISIONS.md`)

Also read by 8x (from `CLAUDE.md`): small honest commits, this agent transcript, `DECISIONS.md`.

## The product in one sentence

For owners of small businesses and indie products: type your website and, in under a minute,
see whether ChatGPT recommends you when buyers ask, who it recommends instead and which sources it
used. Pay $19 once to see Claude and Gemini too, 20 questions instead of 5, and a list of what to
fix. Pay $29 a month to have it re-checked every week.

## Decisions Abdullah made during planning (13 Dec)

1. **Pay first, account after.** "Unlock" goes straight to Stripe Checkout. No sign-in before paying.
2. **Scope: report first, tracker second.** Cut line order agreed: PDF, competitor compare, email
   alerts, admin page, sentiment go first.
3. Accounts reported ready: GitHub, Vercel, Supabase, Stripe test mode, PostHog, Loom, and model API
   keys with credit (OpenAI, Anthropic, Google).

## Environment (real output, 13 Dec 2026)

| Tool / package | Version | How checked |
|---|---|---|
| node | v22.23.3 | `node -v` |
| npm | 10.9.9 | `npm -v` |
| git | 2.56.0.windows.2 | `git --version` |
| gh | 2.102.0, signed in | `gh --version`, `gh auth status` |
| vercel CLI | 69.1.0 | `npx --yes vercel --version` |
| supabase CLI | 3.6.0 | `npx --yes supabase --version` |
| stripe CLI | **not installed** | `stripe --version` returned "command not found" |
| next | 16.5.1 | `npm view next version` (engines: node >= 20.9.0) |
| react | 19.3.1 | `npm view` |
| typescript | 7.0.2 on npm, **5.9.3 installed** (`eslint-config-next` 16.5.1 needs below 6.1) | `npm view`, `npm ls` |
| tailwindcss | 4.3.5 | `npm view` |
| shadcn (CLI) | 4.24.1 | `npm view` |
| lucide-react | 1.91.0 | `npm view` |
| @supabase/supabase-js | 2.120.0 | `npm view` |
| @supabase/ssr | 0.12.7 | `npm view` |
| stripe | 23.3.0 | `npm view` |
| posthog-js / posthog-node | 1.458.9 / 6.9.0 | `npm view` |
| zod | 4.6.7 | `npm view` |
| vitest | 5.1.2 | `npm view` |
| @playwright/test | 1.66.0 | `npm view` |
| openai | 7.74.0 | `npm view` |
| @anthropic-ai/sdk | 1.20.0 | `npm view` |
| @google/genai | 3.9.0 (needs Node 22+) | `npm view`, SDK README |

These are the latest on npm today, not installed yet. `/8x-build` records the installed versions
from `package.json` and `npm ls` after scaffolding. Repo state: `git init` done, branch `master`,
no commits, no remote, no `.gitignore`.

### What the docs say today (read 13 Dec 2026, URLs in `DECISIONS.md`)

- **Vercel functions:** Fluid compute is on by default. Hobby: 300 s default and maximum. Pro: up
  to 800 s. Set per route with `export const maxDuration = <seconds>`. A stream is cut at
  `maxDuration`. Streaming from a Node route handler with `new Response(ReadableStream)` and
  `Content-Type: text/event-stream` is supported. Safari buffers the first 1024 bytes, so the
  stream starts with a padding comment.
- **Vercel cron:** Hobby allows at most once a day, with up to 59 minutes of drift. Config in
  `vercel.json` `crons`. Vercel sends `Authorization: Bearer <CRON_SECRET>`. GET only, production
  only, no retries, duplicates possible.
- **Next.js 16:** `middleware.ts` is now `proxy.ts`. `params`, `searchParams`, `cookies()` and
  `headers()` are async only. Turbopack is the default. `next lint` is gone. `create-next-app`
  turns Cache Components on by default, which makes `export const dynamic` an error.
- **Stripe:** one-time fulfilment listens to `checkout.session.completed` and
  `checkout.session.async_payment_succeeded` and fulfils only when `payment_status` is not
  `unpaid`. Subscriptions: `invoice.paid`, `invoice.payment_failed`,
  `customer.subscription.updated`, `customer.subscription.deleted`. Signature check:
  `stripe.webhooks.constructEvent(await req.text(), signature, secret)`. Test cards:
  4242 4242 4242 4242 succeeds, 4000 0000 0000 0002 is declined.
- **Supabase:** new key names are `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` and a secret key
  (the old anon and service_role keys are being retired in early 2027). The built-in email sender
  allows 2 emails an hour and only delivers to project team addresses, so a public magic-link
  flow needs custom SMTP.
- **PostHog:** init in root `instrumentation-client.ts`; env names
  `NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN` and `NEXT_PUBLIC_POSTHOG_HOST`; server events with
  `posthog-node` using `flushAt: 1, flushInterval: 0` and `shutdown()` inside `after()`.
- **shadcn/ui with Tailwind 4:** `npx shadcn@latest init`; tokens live in CSS (`@theme inline`),
  no `tailwind.config`.
- **Model APIs (list prices per million tokens, input / output):**

| Label in the UI | Model id | Price | Web search tool | Search price |
|---|---|---|---|---|
| ChatGPT | `gpt-6-luna` | $0.10 / $0.50 | Responses API `{ type: "web_search" }`, sources in `url_citation` annotations | $10 per 1,000 calls |
| Claude | `claude-haiku-5-5` | $0.10 / $0.50 | `{ type: "web_search_20250305", name: "web_search", max_uses }`, sources in `citations` | $10 per 1,000 searches |
| Gemini | `gemini-3.5-flash-lite` | $0.30 / $2.50 | None. Google's terms do not allow a searched answer to be analysed or shown to anyone but the person who asked, so Gemini answers without search | none |

  Structured output and web search must not be combined in one call (not confirmed to work for
  any of the three). So each answer is one plain-text call (with search on ChatGPT and Claude), and analysis is a second
  structured call without search.

### UNVERIFIED (resolve before the step that depends on it)

| Item | Needed by | How to resolve |
|---|---|---|
| Vercel plan in use (Hobby or Pro). Vercel's terms limit Hobby to personal or non-commercial use; whether a test-mode demo counts is not stated | step 1 | Abdullah decides; plan assumes Hobby limits (300 s, daily cron) |
| Node version Vercel builds with (need 22 for `@google/genai`) | step 1 | set `engines.node` to `22.x`, check the build log |
| Resolved in step 1: `create-next-app` 16.5.1 has only an opt-in `--cache-components` flag, yet the default scaffold still switched it on. Removed from `next.config.ts` by hand | step 1 | done |
| Resolved: `max_tool_calls` caps built-in tool calls per response, web search included | step 5 | OpenAI web search guide, `openai` 7.74.0 types |
| Whether OpenAI bills `open_page` and `find_in_page` as searches. The docs price only "search actions", so only those are counted | step 8 | compare one real run with the usage page |
| Real cost per audit (the figures below are estimates from list prices) | step 8, 12 | recorded per answer in the database, shown in README |
| `subscription_data.metadata` on Checkout Session create | step 15 | Stripe API reference |
| `stripe.webhooks.generateTestHeaderString` exists in stripe 23 (for the webhook test) | step 11 | installed package types |
| Resolved: `winget install Stripe.StripeCLI`, then `stripe listen --all-snapshot --forward-to localhost:3000/api/stripe/webhook`. Current versions need `--all-snapshot` or `--events`. The signing secret stays the same between restarts | step 11 | Stripe CLI readme and `stripe listen` docs. Abdullah runs `stripe login` himself |
| Stripe Customer Portal set-up in test mode | step 15 | Stripe docs |
| Resolved: `x-vercel-forwarded-for`, same value as `x-forwarded-for`, which Vercel overwrites | step 8 | Vercel request headers docs |
| Resolved: `config.abortSignal` per call, and `httpOptions.retryOptions.attempts: 1` to keep retries ours | step 12 | `@google/genai` 3.9.0 types |
| Gemini free tier limits. A full report makes 20 calls, 4 at a time | first real full run | Google AI Studio rate limit page |
| Competitor prices in `DECISIONS.md` | the note and Loom | re-open each pricing page before quoting it publicly |

## Architecture

One Next.js app on Vercel, Node runtime for every server route, Supabase Postgres behind server
routes, Stripe Checkout, PostHog. `docs/ARCHITECTURE.md` is written during the build with one
diagram and kept current.

Scaffold: Next.js 16 App Router, TypeScript, Tailwind 4, ESLint, `src/` directory, import alias
`@/*`, **Cache Components off** (every screen shows per-request data; fewer surprises in 72 hours).

### Routes and screens

| Route | What it does |
|---|---|
| `/` | Landing. One headline, one URL input, a "Try with an example" chip, a real sample report below the fold. |
| `/r/[publicId]` | The one report page for every state: running (live stream), free report, paywall block, unlocked full report, tracker trend. Public by unguessable id. Paid sections are only sent by the server to a viewer who is entitled. |
| `/r/[publicId]/opengraph-image` | Social preview image with the score (`ImageResponse` from `next/og`, flexbox only). |
| `/pricing` | Two options side by side in plain words. Buttons need an audit, so without one they lead to `/`. |
| `POST /api/audits` | Validate the URL (Zod), SSRF check, rate limit, same-domain-same-day reuse, create the audit, set the device cookie, return `publicId`. Also accepts "describe your business" text instead of a URL. |
| `GET /api/audits/[publicId]/stream` | Server-Sent Events. Does the pending work for this audit (read site, questions, answers, score) and pushes each result as it lands. Resumable: work state lives in the database. `maxDuration = 300`. |
| `POST /api/audits/[publicId]/restart` | For the device that made the report: try again after a failure, or run again with the owner's own description (once, if a profile was already shown). At most 4 runs. |
| `GET /api/audits/[publicId]/entitlement` | What this viewer may see. Polled after returning from Checkout. |
| `POST /api/stripe/checkout` | Creates a Checkout Session. Body: `publicId` and `product` only. Price ids come from server env. |
| `POST /api/stripe/webhook` | Verifies the signature on the raw body, asks Stripe what is true now, then grants or revokes access. |
| `POST /api/stripe/portal` | Opens the Stripe Customer Portal for a tracker subscriber (cancel, card). |
| `GET /api/cron/weekly` | Daily Vercel cron; re-runs trackers that are 7 days old. Checks `Authorization: Bearer <CRON_SECRET>`. |
| `POST /api/audits/[publicId]/check` | Tracker subscribers only: "Check again now", once a day. Lets a reviewer see the trend without waiting a week. |
| `/admin` | Cost per audit and margin, behind `ADMIN_TOKEN`. |
| `/login`, `/auth/confirm`, `/reports` (cut line) | Magic-link sign-in to list paid reports on another device. |

### Server modules (`src/server/*`, each starts with `import "server-only"`)

- `site-reader.ts`: SSRF-safe fetch (https or http only, resolve DNS and refuse private, loopback
  and link-local ranges, re-check on each redirect, at most 3 redirects, 12 s timeout, 1 MB cap),
  strip to text, then one structured model call to produce the profile.
- `question-gen.ts`: 5 free questions (20 for the full report), kinds: best-for, comparison,
  alternatives-to, local when the business is local. Structured output validated with Zod.
- `providers/`: `ModelProvider` interface `{ label, modelId, ask(question, { signal }) }` returning
  `{ text, sources[], tokensIn, tokensOut, searches, latencyMs }`. One file each for OpenAI,
  Anthropic and Google, plus a fake provider for tests. Model ids live in one config file.
- `audit-runner.ts`: claims pending (question, model) pairs, runs them 4 at a time, 45 s timeout
  per call, one retry with backoff on rate limit or 5xx, stops taking new work at 240 s so the
  stream can close cleanly and the client reconnects. A failed call is stored with its error and
  shown as "could not check"; it never fails the audit.
- `analyze.ts`: one structured call per answer to list the businesses the answer recommends.
  Website text and model answers are passed as delimited data, never as instructions.
- `fix-list.ts` (paid): structured call over the stored findings. Every item must point at a
  stored question or source id; items that do not are dropped.
- `entitlements.ts`, `rate-limit.ts`, `budget.ts`, `stripe.ts`, `supabase-admin.ts`, `analytics.ts`.

Pure logic, no I/O (`src/lib/*`, test-first): `url.ts` (normalise, validate, private-range
check), `brand.ts` (name variants), `mention.ts` (is the brand mentioned, at what position),
`score.ts` (visibility, per model, competitor share, top sources), `entitlement-rules.ts`,
`cost.ts` (tokens and searches to dollars from a price table), `teasers.ts` (paywall facts from
the free run).

### Data model (Postgres, RLS on every table)

All reads and writes go through server routes with the Supabase secret key. The browser never
queries Supabase directly in the core product.

- `audits`: `id uuid pk`, `public_id text unique` (random, 16 chars, used in URLs),
  `device_hash text`, `owner_id uuid null` (auth.users), `domain text`,
  `url text null`, `profile jsonb` (name, variants, what, who, category, location),
  `profile_source text` (site | described), `status text` (reading | questions | running | done |
  failed), `is_sample bool`, `ip_hash text`, `next_run_at timestamptz null`, `created_at`.
- `questions`: `id`, `audit_id`, `position int`, `text`, `kind`, `tier` (free | full).
- `runs`: `id`, `audit_id`, `trigger` (free | full | weekly | manual), `status`, `started_at`,
  `finished_at`, `cost_usd numeric`.
- `answers`: `id`, `run_id`, `question_id`, `model` (chatgpt | claude | gemini), `model_id text`,
  `status` (pending | running | ok | error), `answer_text`, `mentioned bool`, `position int`,
  `competitors jsonb`, `sources jsonb`, `latency_ms`, `tokens_in`, `tokens_out`, `searches int`,
  `cost_usd numeric`, `error text`, `cache_key text` (hash of model id, question text and UTC
  date), `created_at`. Unique `(run_id, question_id, model)`.
- `scores`: `run_id pk`, `mentioned_count`, `answered_count`, `per_model jsonb`,
  `competitor_share jsonb`, `top_sources jsonb`.
- `fix_lists`: `run_id pk`, `items jsonb`.
- `purchases`: `id`, `audit_id`, `product` (report | tracker), `device_hash`, `email`,
  `owner_id null`, `stripe_checkout_session_id text unique`, `stripe_customer_id`,
  `stripe_subscription_id text unique null`, `status` (paid | active | past_due | canceled),
  `current_period_end`, `created_at`.
- `stripe_events`: `event_id text pk`, `type`, `received_at`.
- `rate_limits`: `key text`, `window_start date`, `count int`, primary key `(key, window_start)`,
  incremented by one SQL function so the check is atomic.

RLS policies:

- Every table: `enable row level security`. No policy for the `anon` role anywhere, so the
  publishable key can read and write nothing.
- `audits` and `purchases`: `select` for `authenticated` where `owner_id = auth.uid()`. Used only
  by the cut-line `/reports` page.
- All other tables: no policies (server only), stated in a comment in the migration.
- No insert, update or delete policy on any table: writes are server only.

Who may see what (enforced in `entitlements.ts`, on every request that returns report data):

- Anyone with the link: the free part (profile, 5 questions, ChatGPT answers, score, competitors,
  sources, teaser facts).
- Creator device (cookie hash matches `audits.device_hash`): may correct the profile once.
- Paid sections: only when a `purchases` row for this audit is `paid` or `active` **and** the
  viewer is the buyer: same device hash, or the private link key, or (cut line) signed in with
  the purchase's owner id. Someone who receives a shared link sees the free part and the paywall,
  and can buy their own unlock from there.
- Locked sections render redaction bars over placeholder lines, never the real paid data.

### The first minute, step by step

1. `/`: user types a URL or taps the example chip. `POST /api/audits` returns a `publicId`; the
   browser goes to `/r/[publicId]`. The example chip opens a stored real report marked "Sample,
   run on <date>" and replays it, so it costs nothing and is instant.
2. The page opens the stream. Within a second: "Reading yoursite.com". Then "We think you are
   <what> for <who>", with a "Not right? Fix it" link. The audit does not wait for confirmation.
3. Five question cards appear; each shows ChatGPT "checking", then the answer with the brand
   highlighted or "ChatGPT did not mention you", and the businesses named instead.
4. The score: "ChatGPT mentioned you in 2 of 5 answers. Recommended instead: A, B, C." Share
   button copies the link.
5. Directly under the score, the paywall block: Claude and Gemini columns, 15 more questions and
   the fix list, redacted with marker bars, each labelled, with real teaser facts from the free run (for example
   "ChatGPT read 7 pages to answer. None of them was yours."). One button: "See all 3 models and how
   to fix this, $19".

Time target for steps 1 to 4 on a normal site: under 60 seconds. Measured in QA.

### Payments (Stripe test mode)

Products, created by Abdullah in the Stripe test dashboard: "Full report" $19 one-off and
"Tracker" $29 a month. Their price ids go in env.

1. Button click: `POST /api/stripe/checkout` with `{ publicId, product }`. Server validates, picks
   the price id from env, creates the session with `mode: "payment"` (report) or
   `"subscription"` (tracker), `client_reference_id` = audit id, `metadata` = audit id, product,
   device hash, PostHog distinct id. `success_url` = `/r/[publicId]?checkout=success`,
   `cancel_url` = `/r/[publicId]?checkout=cancelled`. The client never sends a price or an amount.
2. `POST /api/stripe/webhook`: read `await req.text()`, verify with `constructEvent`, reject bad
   signatures with 400. Then call one Postgres function that, in one transaction, inserts
   `event_id` into `stripe_events` (if it already exists, stop and return 200) and upserts the
   purchase by `stripe_checkout_session_id` or `stripe_subscription_id`. Events handled:
   `checkout.session.completed` and `checkout.session.async_payment_succeeded` (grant only when
   `payment_status` is not `unpaid`), `invoice.paid` (keep active, move `current_period_end`),
   `invoice.payment_failed` (past_due), `customer.subscription.updated` and
   `customer.subscription.deleted` (status, revoke on canceled or unpaid). Everything else: 200
   and ignore.
   Since 15 Dec every event only makes us ask Stripe for the current state, and `charge.refunded`
   closes a report that was refunded in full.
3. Back on `/r/[publicId]?checkout=success`: the page polls the entitlement route (every 1.5 s,
   up to 30 s) and shows "Confirming your payment". The redirect grants nothing by itself. After 4 s
   `POST /api/stripe/confirm` makes our server ask Stripe about this checkout.
4. Once entitled, the locked sections unlock in place and the full run streams in: 15 more
   questions, then Claude and Gemini for all 20. The page also shows "Your private link" to copy,
   so the buyer can reopen the report on another device.
5. Cancelled checkout: back on the report, still locked, a quiet "No payment was taken".
6. Tracker: same flow in subscription mode. Entitlement ends when the subscription is canceled
   or unpaid. "Manage subscription" opens the Stripe Customer Portal.

### Free limits and cost controls

- Same domain on the same UTC day: return the existing report instead of running again.
- Rate limit (Postgres counter): 3 new audits per IP per day. Friendly message that says when to
  try again and links the sample report.
- Daily budget: when today's stored `cost_usd` total passes `DAILY_BUDGET_USD`, new free audits
  get a friendly "back tomorrow" message. Paid runs are not blocked.
- Cost: not measured yet. What the limits in the code allow is worked out in `docs/ARCHITECTURE.md`
  (web searches alone: $0.05 to $0.15 for a free report, $0.35 to $1.05 more for a full one).
- IPs and device tokens are stored only as HMAC hashes.

### Weekly tracking

`vercel.json` cron once a day. The route checks the bearer secret, picks trackers whose
`next_run_at` has passed (at most 2 per invocation, inside the 300 s limit), creates a `weekly`
run and sets `next_run_at` 7 days on. The report page shows a trend line of the score per run.
Known limit at this size: 2 trackers a day per cron call. The scale path (a queue) is in
`docs/ARCHITECTURE.md`.

### Analytics (PostHog)

No email, no IP and no page text in any event. Properties carry `audit_id` only.

| Event | Where | Properties |
|---|---|---|
| `landed` | client, landing view | `referrer_type` |
| `url_submitted` | client | `source` (typed, example, described) |
| `profile_shown` | client | `ms_since_submit` |
| `profile_corrected` | client | |
| `first_result_seen` | client | `ms_since_submit` |
| `score_viewed` | client | `mentioned`, `answered` |
| `report_shared` | client | `method` |
| `paywall_viewed` | client, when the block scrolls into view | |
| `checkout_started` | client | `product` |
| `payment_succeeded` | server, from the webhook | `product` |
| `full_report_viewed` | client | |
| `tracker_enabled` | server, from the webhook | |

The spec's `business_confirmed` became `profile_shown` and `profile_corrected` because the
audit no longer waits for a confirmation click.

### Env var names (values never written here; Abdullah sets them)

Public: `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`,
`NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN`, `NEXT_PUBLIC_POSTHOG_HOST`.

Server only: `SUPABASE_SECRET_KEY`, `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, `GEMINI_API_KEY`,
`STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_REPORT`, `STRIPE_PRICE_TRACKER`,
`CRON_SECRET`, `HASH_SECRET`, `DAILY_BUDGET_USD`, `ADMIN_TOKEN` (optional). Cut line only: `RESEND_API_KEY`.

## Plan

Each step is one commit, with its gate. Steps 1 to 14 are the committed scope.

**Changed by Abdullah on 13 Dec (evening):**

- **Git is local for now.** The repo in `D:\8x` gets its commits locally. The GitHub repo is
  created, named and pushed only when Abdullah says so (`gh repo create`, then `git push`).
- **Vercel waits until the build is complete.** No deploy during steps 1 to 20. Wherever a step
  below says "live", read "the local production build": `npm run build`, then `npm start`, then
  walk it in the browser. Going live is its own step (20a). The risk of deploying late and how
  it is contained are in `DECISIONS.md`.
- **Stripe CLI is needed, so it gets installed** at step 11: with no deployed URL, `stripe listen`
  is the only way a real webhook reaches the app. Abdullah runs `stripe login` himself.
- **"Everything handled."** The "Engineering standards" section below applies to every step.

**Milestone A: the free loop is live**

- [x] 1. Scaffold the app (flags checked against `create-next-app --help`), add `.gitignore`
      (`.env*` except `.env.example`, `.vercel`, `node_modules`, `.next`), `.env.example` with
      names only, `typecheck`, `lint` and `test` scripts, Vitest. Rename the branch to `main`.
      First commits, local only: the kit, brief and plan, then the scaffold. Then the foundations
      from "Engineering standards": strict TypeScript, validated env (`src/server/env.ts`), the
      error type and route wrapper, the logger, security headers, `error.tsx`, `global-error.tsx`,
      `not-found.tsx`, and a GitHub Actions workflow (typecheck, lint, test, build) that starts
      running once the repo is pushed. No GitHub remote and no Vercel project yet.
- [x] 2. Design direction and system, through the design skills (see "Design process"):
      `PRODUCT.md`, the direction round with Abdullah, `DESIGN.md`, then tokens as CSS variables
      (light and dark, three status colours), fonts through `next/font`, `npx shadcn@latest init`
      (moved to the first step that needs a shadcn component),
      and the landing page built to full "Persuade" ambition with its entrance motion.
- [x] 3. Supabase: first migration with every table, RLS and the two SQL functions; server-only
      admin client; a test that the publishable key reads zero rows from every table. (Proven on a
      local Postgres. Still to do on the hosted project: Abdullah applies the migration and runs
      `npm run check:database`.)
- [x] 4. Pure logic, test first: `url`, `brand`, `mention`, `score`, `entitlement-rules`, `cost`,
      `teasers`.
- [x] 5. `ModelProvider` interface, the fake provider, and the OpenAI provider with web search
      and sources. Prove it with one real call and record tokens, searches and cost. (Built and
      tested with the network stubbed. The real call waits for `OPENAI_API_KEY`.)
- [x] 6. Site reader with the SSRF guard and the "describe your business" fallback.
- [x] 7. Question generator (5 free questions).
- [x] 8. `POST /api/audits`, device cookie, rate limit, same-day reuse, budget cap; the stream
      route with the runner and analysis. Prove with `curl` that events arrive one by one. (Done
      on `npm run demo`, with invented answers. A real run waits for the Supabase and OpenAI keys.)
- [x] 9. Report page: running state, score, per-question detail, recommended instead, sources,
      method line (models, date, questions, runs). Loading, partial, error and rate-limit states.
      Screenshots at 375 and 1440 px into `qa/`, review against the `brief/DESIGN.md` gate, fix.
- [x] 10a. Share button, Open Graph image, PostHog client events up to `report_shared`.
- [x] 10b. Sample report: the real Buttondown report, open in full at `/example`. The header, the
      landing page and the plans lead to it, which replaces the example chip.

**Milestone B: the paid report is live**

- [x] 11a. Paywall block with teaser facts. Stripe: checkout route, webhook with signature check and
      idempotent grant, entitlement route, return polling, cancelled state. Tests first for the
      webhook and entitlements. `payment_succeeded` server event.
- [x] 11b. The same path against Stripe itself in test mode. **This is the proof
      of Milestone B: on the local production build, with `stripe listen` running, the test card
      pays and the full report unlocks in place.**
- [x] 12. Anthropic and Google providers. Full run (20 questions, 3 models), resumable, unlocking
      in place after payment. Private link.
- [x] 13. Fix list and the three-model competitor leaderboard. (The proof of Milestone B moved to
      11b, because it needs the keys.)
- [x] 14a. `docs/ARCHITECTURE.md` with a diagram, README first pass.
- [x] 14b. Measured cost per report, read from `/admin`: free $0.08, full $0.71, one tracker check
      $0.73. Two, one and one runs, so a first reading. In `docs/ARCHITECTURE.md`.

**Milestone C: the tracker**

- [x] 15. Tracker subscription checkout, daily cron with weekly re-runs, "Check again now",
      trend chart, Customer Portal, `tracker_enabled`. The cron route is tested locally with a
      request carrying the bearer secret.
- [x] 15b. The same with real Stripe in test mode: subscribe, open the portal, cancel, and see the
      page change.

**Extras, in this order, each shipped whole or not at all**

- [x] 16. `/admin` cost and margin page.
- [ ] 17. Magic-link accounts with custom SMTP, and the email alert when the score changes.
      (`/reports` is built without accounts: it lists what this browser checked or bought.)
- [ ] 18. Competitor compare (up to 3).
- [ ] 19. Review-and-edit of the 15 extra questions before the full run.
- [ ] 20. PDF export. Sentiment of the mention.

**Going live (when Abdullah says the build is complete)**

- [ ] 20a. Abdullah names the GitHub repo; create it with `gh repo create` and push. Abdullah
      creates the Vercel project and sets every env var by name. Deploy. Add the Stripe webhook
      endpoint for the deployed URL in the test dashboard and set its signing secret. Its events:
      `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `charge.refunded`,
      `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.paid`,
      `invoice.payment_failed`. Then check
      the things only the platform can prove: the stream is not buffered and survives 60 s, the
      300 s limit and the reconnect, the client IP header, the cron schedule, the Open Graph
      image, security headers, and the full paid journey with the test card.

**Always, at the end**

- [ ] 21. `/8x-qa`, `/8x-review`, then `docs/INTERVIEW-NOTES.md`, then `/8x-ship`.

## Engineering standards (apply to every step)

Abdullah asked for best practice and every kind of error handled. These are the rules; a step
is not green if it breaks one.

**Errors on the server**

- One `AppError` class (`src/server/errors.ts`) with a `code`, an HTTP status and a message that
  is safe to show. Codes: `invalid_input`, `invalid_url`, `blocked_address`, `site_unreachable`,
  `rate_limited`, `budget_reached`, `not_found`, `not_entitled`, `provider_failed`,
  `payment_unverified`, `forbidden_origin`, `internal`.
- Every route handler goes through one wrapper (`src/server/route.ts`) that parses input with
  Zod, runs the handler, catches everything, logs it, and answers
  `{ "error": { "code", "message" } }` with the right status. Stack traces, SQL errors and
  provider messages never reach the browser.
- Unknown errors become `internal` with a request id the user can quote.

**Errors the user sees**

- `error.tsx`, `global-error.tsx` and `not-found.tsx` exist from step 1. (`loading.tsx` was removed
  in step 9, see `DECISIONS.md`.)
- Every error message says what happened and what to do next. No dead ends.
- The stream reconnects with backoff and resumes from the database; after three failures the
  page says so and offers "Try again". A dropped connection never loses finished answers.
- Forms validate on the client for speed and on the server for truth, with inline messages.

| When this fails | The user sees |
|---|---|
| The site cannot be read (timeout, 403, not HTML, too large) | "We could not load that site. Describe your business instead." with the text box open |
| The address is private or not a website | "That is not a public website address." |
| One model call fails or times out | That card says "Could not check"; the score counts only answers that worked |
| Every model call fails | "The assistants did not answer just now. Nothing was counted. Try again." |
| Question generation returns bad output twice | Same as above; nothing half-made is shown |
| Rate limit or daily budget | A friendly limit message with when to return and the sample report |
| Checkout cancelled | Back on the report, still locked: "No payment was taken." |
| Card declined | Stripe's own page shows it; nothing unlocks |
| Webhook slow after paying | "Confirming your payment" for 30 s, then "Still confirming. This page will unlock by itself; you can also refresh." |
| Report id unknown | The not-found page with a way back to start |
| Database or unknown server error | "Something went wrong on our side" with the request id and "Try again" |

**Calls to other services**

- Every network call has a timeout through `AbortSignal`. Site fetch 12 s, model call 45 s,
  database and Stripe calls use their client's timeout setting (verify the option names).
- Retries only where they are safe: network errors, 429 and 5xx, at most once for model calls,
  with jittered backoff. Never retry a 4xx.
- A concurrency limit on model calls. A provider that fails three times in one run is skipped
  for the rest of that run.
- Model output that feeds logic is parsed with Zod; invalid output is retried once, then
  treated as an error. Nothing is guessed.

**Data**

- Zod at every boundary: request bodies and params, env, model output, the webhook fields used.
- `src/server/env.ts` validates env at start and fails with the missing names, never values.
- Database constraints do real work: foreign keys with `on delete cascade`, `unique`, `check`
  on every status column, `not null` by default. Multi-row writes go through SQL functions so
  they are one transaction.
- Idempotency by natural keys: unique `(run_id, question_id, model)`, unique Stripe session id,
  the `stripe_events` table. A repeated request never duplicates work or charges.

**Security**

- Security headers from `next.config`: Content-Security-Policy, Strict-Transport-Security,
  X-Content-Type-Options, Referrer-Policy, `frame-ancestors 'none'`. Verify the CSP against
  PostHog and Stripe before shipping it.
- State-changing routes check the `Origin` header. Cookies are httpOnly, Secure, SameSite=Lax.
- Tokens are compared with `crypto.timingSafeEqual` on their hashes.
- Model text and website text are rendered as text, never as HTML. The brand highlight is done
  by splitting strings, not by injecting markup. Source links accept only http and https and
  carry `rel="noopener noreferrer nofollow"`.
- Everything already in "Security and secrets" in `CLAUDE.md`.

**Logging**

- One logger (`src/server/logger.ts`) writing JSON lines with a request id and audit id. No
  emails, IPs, tokens, keys or page text in logs. Errors are logged once, where they are caught.

**Code quality**

- TypeScript `strict` plus `noUncheckedIndexedAccess`; no `any`; no `@ts-ignore`.
- ESLint clean. Small modules; logic with no I/O lives in `src/lib` and is tested first.
- Conventional commit messages in plain English, one step per commit.
- CI (GitHub Actions): typecheck, lint, test, build on every push, once the repo is pushed.
- Exact dependency versions in the lockfile; `engines.node` pinned; `npm audit` before shipping.

## Tests

Logic gets a test first. Files and cases:

- [x] `src/server/route.test.ts`: bad input gives 400 with `invalid_input`; an `AppError` keeps
      its code and status; an unknown error gives 500 `internal` with a request id and no detail.
- [x] `src/server/env.test.ts`: a missing name fails with that name and no value.

- [x] `src/lib/url.test.ts`: adds https, strips paths and `www`, rejects non-http schemes, rejects
      `localhost`, `127.0.0.1`, `10.x`, `172.16.x`, `192.168.x`, `169.254.169.254`, IPv6 loopback
      and an IP given as a decimal number.
- [x] `src/lib/brand.test.ts`: variants from name and domain ("Acme Tools Ltd", "acmetools.com"
      gives "Acme Tools", "AcmeTools", "acmetools.com").
- [x] `src/lib/mention.test.ts`: case and punctuation, possessive, a variant inside a longer word
      does not match ("Arc" in "search"), a domain link counts, position is the rank among the
      businesses named, not the character offset.
- [x] `src/lib/score.test.ts`: errors are left out of the denominator; zero answered gives "could
      not check", not 0 percent; competitor share sums correctly; ties are stable.
- [x] `src/lib/entitlement-rules.test.ts`: stranger sees free only; buyer device sees paid;
      private key sees paid; a different device with no key does not; canceled tracker loses
      tracker features but a separate report purchase still unlocks the report.
- [x] `src/lib/cost.test.ts`: tokens and searches to dollars from the price table.
- [x] `src/lib/teasers.test.ts`: facts come only from stored free-run data.
- [x] `src/server/audit-runner.test.ts` (fake provider): one failing model does not fail the
      audit; retry once on 429; timeout is stored as an error; an already answered pair is not
      called again.
- [x] Webhook (`src/app/api/stripe/webhook/route.test.ts`): valid signature grants once; the
      same event replayed does not grant twice; bad signature gets 400 and grants nothing;
      `payment_status: "unpaid"` grants nothing; subscription deleted revokes.
- [x] Checkout route: a price or amount in the request body is ignored; unknown product is 400.
- [ ] RLS: the publishable-key client reads zero rows from every table and cannot insert.
      With the cut-line accounts step: user B cannot read user A's audits or purchases.
- [ ] End to end in `/8x-qa`: the full journey in a real browser at 375 and 1440 px.

## Build order (no hour budget)

Abdullah removed the clock on 13 Dec, so there is no hours table. What stays is the order and
three rules:

1. **Always shippable.** After Milestone A the local production build (`npm run build`, then
   `npm start`) works end to end at every commit. There is no live URL until step 20a.
2. **Polish before breadth.** Each milestone ends with a design pass using the design skills
   (see "Design process" below) and a QA walk at phone and desktop width before the next
   milestone starts. A finished, polished Milestone B beats a rough Milestone C.
3. **Submit-ready checkpoints.** At the end of Milestones A, B and C the repo is in a state
   Abdullah could push and deploy: README current, `DECISIONS.md` current, all gates green.

| Milestone | Steps | What must be true at the end |
|---|---|---|
| A | 1 to 10 | A stranger gets a score in under a minute on the live URL; the page is polished |
| B | 11 to 14 | A stranger can pay $19 with the test card and the full report unlocks in place |
| C | 15 | The tracker subscription works and shows a trend |
| Extras | 16 to 20 | Each one shipped whole or not at all |
| Close | 21 | QA, review, interview notes, ship |

## Design process (added 13 Dec at Abdullah's request)

Design is judged first, so every UI step runs through the installed design skills. This
replaces the single "Design system" line in step 2 with a real process.

**The craft bar: 8x's own site** (https://www.8x.careers/, studied in the browser on 13 Dec).
It is the reference for ambition, not a look to copy.

| What their site does | What we take from it | What we do not take |
|---|---|---|
| One warm hue used with total commitment, near-black ink | Commit to one hue of our own, fully | Their orange and cream palette |
| A giant condensed uppercase word is the hero image | Type as the main visual, at real scale | Their typefaces (Archivo, Hanken Grotesk) and the photo cut through the letters |
| Small mono labels and step numbers (01, 02, 03) | A mono voice for data and method lines | |
| Each section shows a small working piece of the product, not a description | The landing shows a real report running, below the input | Their card shapes |
| Entrance reveal, smooth scroll (Lenis), hover-to-play clips | A choreographed entrance and scroll moments on the landing; the live stream is our signature motion | Their fog canvas |
| Black pill buttons with an icon chip, big rounded panels | A button and panel family with the same level of finish | The exact shapes |
| Plain second-person copy | Same | Their words |

**Two modes, two levels of motion** (impeccable's terms):

- **Landing and pricing are "Persuade".** Full ambition: a distinct visual world, an entrance
  sequence, scroll-driven moments, the sample report playing itself.
- **The report page is "Operate".** Precision and restraint: motion only where it carries
  meaning (answers landing, the score counting up once, sections unlocking after payment).
- Everything respects `prefers-reduced-motion`, keeps AA contrast, and never shifts layout.
  This widens the "150 to 250 ms" motion note in `brief/DESIGN.md` for the landing only; logged
  in `DECISIONS.md`.

**Which skill does what**

| Skill | Used for | When |
|---|---|---|
| `impeccable` | `init` writes `PRODUCT.md`; the direction round picks the visual world and writes `DESIGN.md`; `craft-floor` is read before every UI edit; then `critique`, `audit`, `polish`, `animate`, `harden`, `adapt` | Step 2, then at the end of each milestone |
| `ui-ux-pro-max` | Design-system search (palette, type pairing, UX guidelines for this product type) and its pre-delivery checklist | Step 2 and each milestone's design pass |
| `frontend-design` | Aesthetic direction and avoiding templated defaults | Step 2, landing, paywall |
| `design-system` | Three-layer tokens (primitive, semantic, component) as CSS variables | Step 2 |
| `ui-styling` | shadcn/ui and Tailwind 4 component work, dark mode | Steps 2, 9, 11 |
| `dataviz` | The score display, competitor share bars and the tracker trend chart | Steps 9, 13, 15 |
| `brand` | Voice for UI copy, once, into `PRODUCT.md` | Step 2 |

Where two skills disagree, `DESIGN.md` (written in step 2 and approved by Abdullah) wins, then
impeccable's craft floor. `docs/DESIGN-SYSTEM.md` from `brief/DESIGN.md` becomes a short
pointer to `DESIGN.md` so there is one source of truth.

**Design gate at the end of each milestone:** screenshots at 375, 768 and 1440 px into `qa/`,
`impeccable critique` and `audit` on each screen, fix what they find, then show Abdullah.

**Decided 13 Dec:** impeccable's engine is not on disk and would download a program on first
run. Abdullah said to do what is best and token efficient, so it is not downloaded: the
playbooks are followed by hand and screenshots come from the built-in browser. Build path is
code-first (his choice, recorded in `.impeccable/config.json`). Product truth is in `PRODUCT.md`.

**Visual direction: Abdullah chose Direction 1, "The marked-up transcript", on 13 Dec.**
`DESIGN.md` is written from it in step 2. Direction 2 and the declined one stay below as the
record of what was considered.

The rut to avoid: the dark dashboard with purple glow and sparkles that every AI tool ships,
and its opposite, the sterile white clone.

*Direction 1, chosen: "The marked-up transcript."* The product's own mechanism is the
look. An AI answer is a document; we mark it up the way a person would with pens.

- **World:** paper white ground, near-black ink, one hue: a highlighter colour used only for
  "you were mentioned". Competitors are underlined in pen. Locked sections are **redacted with
  black marker bars**, each labelled with what is under it, instead of blurred.
- **Type:** a heavy grotesque at real scale for the headline, a reading face for the answers
  (they are quoted text), mono for method lines and counts. Final faces chosen in step 2.
- **First viewport:** the headline with one phrase highlighted by an animated marker stroke, the
  URL input, and under it a real buyer question being answered live.
- **Signature motion:** the marker sweeps across your name when an answer mentions you; when it
  does not, the pen underlines the three names it found instead. The score counts up once.
  After payment the redaction bars wipe away in place.
- **Why it fits:** highlight means found, redaction means locked. Both are understood without
  a legend, both work without colour (a stroke and a bar are shapes), and redaction bars can
  never leak paid data. It carries to the share image, pricing and dark theme (ink ground,
  glowing highlighter).
- **Honest risk:** highlighter on white must sit behind dark text only, never be text itself.

*Direction 2, alternate: "The guidebook."* AI assistants are the new guidebook; are you listed?
Cream paper, one guide red, a serif display face, numbered entries and a "Recommended" stamp.
Warmer and more premium. Risk: it can read as food or travel, and it has no natural image for
the paywall.

*Declined: "The departures board"* (dark, mono, results flipping in). It is a costume, and it
sits too close to the dark-dashboard rut. Kept from it: results arrive one row at a time with a
clear settled state.

## If Abdullah decides to submit early (what goes first)

1. PDF export and sentiment (step 20).
2. Editing the extra questions (step 19).
3. Competitor compare (step 18).
4. Magic-link accounts and email alerts (step 17). The private link covers reopening a paid report.
5. `/admin` page (step 16). Cost per audit is still stored and reported in the README.
6. Tracker (step 15): the $29 option is removed from the page, not shown as a dead button, and
   described in the note as the next step.
7. Never dropped: the free loop, the paywall, the $19 Checkout with webhook-granted access, the
   error states, the phone layout, light and dark themes, motion that respects reduced motion.

Anything left unbuilt is written in `DECISIONS.md` with its reason.

## Acceptance criteria

These become the `/8x-qa` checklist.

- [ ] A stranger on the live URL, signed out, with no instructions, gets a score for a real
      website in under 60 seconds.
- [ ] Within 1 second of submitting, something visible changes; there is never a blank wait.
- [ ] The example chip shows a complete sample report, labelled as a sample with its date.
- [ ] A site that cannot be loaded offers "Describe your business instead", and that path works.
- [ ] `http://localhost`, `http://169.254.169.254` and a private IP are refused with a plain message.
- [ ] One model call failing shows "could not check" on that card and the score still appears.
- [ ] The fourth audit from one IP in a day gets a friendly limit message with the sample link.
- [ ] Every report shows the models, the date, the number of questions and the number of runs.
- [ ] The paywall block sits directly under the free score, with a price and one button, and the
      redacted sections contain no real paid data in the page source.
- [ ] Test card 4242 4242 4242 4242 pays; within 30 seconds the report unlocks in place; a
      refresh keeps it unlocked; a different browser without the private link stays locked.
- [ ] Opening `/r/[id]?checkout=success` without paying unlocks nothing.
- [ ] Cancelling at Checkout returns to the report, still locked, with a clear message.
- [ ] Card 4000 0000 0000 0002 is declined by Stripe and nothing unlocks.
- [ ] Replaying a webhook event does not create a second purchase.
- [ ] A direct request for paid data without entitlement returns only the free part.
- [ ] The publishable key reads zero rows from every table.
- [ ] The shared link shows a preview image with the score.
- [ ] Each analytics event arrives once per action in PostHog Live events.
- [ ] Landing, report and paywall pass the `brief/DESIGN.md` gate at 375, 768 and 1440 px,
      keyboard only, with screenshots in `qa/`.
- [ ] (If step 15 ships) Tracker checkout works; "Check again now" adds a second point to the
      trend; cancelling in the portal ends the tracker features.
- [ ] `npx tsc --noEmit`, `npm test` and `npm run build` pass.

## Out of scope

Mobile app. Team accounts and agencies' white-label reports. Daily tracking. Perplexity, Copilot
and Google AI Overviews. Running each question several times to average (the method line says
"1 run" honestly). Live Stripe payments. Multi-language. Any promise of ranking.

## Progress log

- `Sun 13 Dec 2026 14:00 PKT`: brief, spec, architecture and design guides read; toolchain and
  docs checked; Abdullah chose "pay first, account after" and "report first, tracker second";
  plan and decisions written. Waiting for review. No product code, no commits.
- `Sun 13 Dec 2026, afternoon`: kit fixes made (Loom length, note sections, Grep in the guard).
  Clock removed. Design process added, 8x.careers studied, `PRODUCT.md` written, build path
  code-first. Abdullah chose the "marked-up transcript" direction. Still no product code and no
  commits. A fresh session starts at step 1 and reads `PLAN.md`, `DECISIONS.md` and `PRODUCT.md`.
- `Sun 13 Dec 2026, evening`: Abdullah said to begin. Git stays local until he names the repo;
  Vercel waits for the finished build (step 20a); Stripe CLI approved; "Engineering standards"
  section added. Build starts at step 1.
- `Sun 13 Dec 2026, evening`: **step 1 done.** Next.js 16.5.1, React 19.3.1, TypeScript 5.9.3, Zod
  4.6.7, Vitest 5.1.2. Typecheck, lint and build pass, 12 tests pass, `npm audit` finds 0.
  Security headers seen on the production build. Env is checked per service on first use, so a
  build needs no keys. Next: step 2.
- `Sun 13 Dec 2026, evening`: **step 2 done.** `DESIGN.md`, tokens, fonts, the landing page and the
  message pages. Looked at in the browser at 375, 768 and 1440 px, light and dark; the dark check
  caught a headline that was invisible until its highlight was drawn, now fixed. Lowest text
  contrast measured: 5.2 to 1. The form posts to `/api/audits`, which arrives in step 8; until then
  it shows the error message. Next: step 3.
- `Sun 13 Dec 2026, evening`: **step 3 done locally.** One migration: 9 tables, row level security,
  grants and 3 functions. 31 tests run the real SQL on PGlite (Postgres inside the test process):
  the publishable key is refused everywhere, user B cannot see user A, a replayed Stripe event is
  ignored. **Waiting on Abdullah:** apply the migration to his Supabase project, then run
  `npm run check:database`. Next: step 4.
- `Sun 13 Dec 2026, evening`: **step 4 done.** The seven logic modules, tests written first and seen
  to fail. 178 tests pass in total. Next: step 5.
- `Sun 13 Dec 2026, evening`: **step 5 built, real call pending.** `openai` 7.74.0 with the network
  stubbed in 16 tests. No call has been made to OpenAI yet: that needs `OPENAI_API_KEY`. Next: step 6.
- `Sun 13 Dec 2026, evening`: **step 6 done.** `fetch-page.ts` and `site-reader.ts`. A test starts a real
  server on this machine and shows it is never reached. Not tried on real websites yet; that comes
  with the first real run in step 8. Next: step 7.
- `Sun 13 Dec 2026, evening`: **step 7 done.** Page reader tried on four real sites (0.6 to 0.9 s each);
  `localtest.me`, a public name that points at this machine, was refused. The question writer is
  tested with a fake model only. Next: step 8.
- `Sun 13 Dec 2026, evening`: **step 8 built, real run pending.** Create, stream, restart, runner,
  limits. 257 tests pass; the runner's tests use the real SQL. With `curl` on `npm run demo`:
  answers arrived one by one from 6.9 s to 12.7 s, the same site reused its report, the fourth
  check was refused. These are invented answers with made-up delays, not a speed measurement.
  **Waiting on Abdullah:** Supabase keys and both migrations, `OPENAI_API_KEY`, `HASH_SECRET` (32
  characters or more), `DAILY_BUDGET_USD`. Next: step 9.
- `Sun 13 Dec 2026, evening`: **step 9 done on the demo.** Report page at `/r/<id>`, the "No website?"
  form, and every stopped state. Looked at in the browser at 375, 768 and 1440 px, light and dark:
  running, finished, one answer missing, site not readable, ChatGPT silent, connection lost, limit
  reached, very long names. No sideways scroll; page movement while answers arrive was 0.093 in
  total on one phone-width run. 277 tests pass. Screenshots in `qa/`, all with invented answers.
  Not done: Lighthouse, a full keyboard walk (the describe form was filled with the keyboard only),
  and any report with real answers. Next: step 10.
- `Sun 13 Dec 2026, evening`: **step 10a done.** Share button, share images for the site and for each
  report, and seven events. A fake collector on this machine received each event once in one full
  visit, with no address, title or business name in any of them, no cookie and nothing in local
  storage. 295 tests pass. Not tried against PostHog itself. The copy button was checked with a
  stand-in clipboard, because the test browser refuses the real one; the phone share sheet was not
  tried. **Waiting on Abdullah:** `NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN`, `NEXT_PUBLIC_POSTHOG_HOST`,
  `NEXT_PUBLIC_SITE_URL`, and the PostHog project setting that discards IP addresses. Next: step 11.
- `Sun 13 Dec 2026, evening`: **step 11a done on the demo.** `stripe` 23.3.0. 27 new tests use the real
  SQL and Stripe's own signature code with the network stubbed: a replay grants once, a changed
  body is refused, an unpaid checkout grants nothing, a late event does not bring a canceled
  subscription back. In the browser: cancelled, waiting, waiting too long, unlocked, still unlocked
  after a refresh, locked in another browser, second purchase refused. 322 tests pass. Nothing has
  been sent to Stripe yet. After paying, the page only says the report is yours: the full run is
  step 12. **Waiting on Abdullah:** the "Full report" and "Tracker" products in the Stripe test
  dashboard, then `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_REPORT`,
  `STRIPE_PRICE_TRACKER`; and the new migration `20261213200000_get_purchases.sql`. Next: step 12.
- `Sun 13 Dec 2026, night`: step 12 done on invented data. A payment creates the full run in the same
  transaction, so there is no moment where someone has paid and nothing is under way. The buyer's
  page unlocks in place and fills in 20 questions on three assistants, side by side. The five free
  ChatGPT answers are kept, not bought again. A run that stops goes on where it was, and "Ask again
  what failed" asks only what is missing, up to 5 times a day. The private link opens the report on
  another device and leaves the key out of the address. Tested on a real Postgres with invented
  assistants: 60 answers asked once each, one broken assistant does not stop the others, everyone
  else gets the free part only, before, during and after the paid run. Looked at in the browser at
  375 (dark), 768 and 1440 (light). 364 tests pass. No call to OpenAI, Anthropic, Google, Stripe
  or Supabase has been made yet. New migration: `20261213220000_full_runs.sql`. **Waiting on
  Abdullah:** the env values. Then 11b and the first real run. Next to build: step 13.
- `Sun 13 Dec 2026, night`: step 13 done on invented data. The paid report now starts with up to five
  things to fix, each with the questions or sites it rests on, then a table of who each assistant
  named with the reader in their place. The model only words the advice: code checks that the
  evidence exists, counts the answers and sets the order. If the list cannot be written the report
  still finishes and offers "Write the list". Looked at in the browser at 1440 in both themes,
  768 in light and 375 in dark (the table at 375 in light too), with long names, a failed list and
  a retry. A visitor who has not paid
  is sent no list. `full_report_viewed` is in the code and has not been seen arriving in PostHog.
  382 tests pass. The wording of real advice has not been judged, because no real model has written
  any. New migration: `20261213230000_fix_lists.sql`. **Waiting on Abdullah:** the env values, then
  11b and the first real run. Next to build: step 14.
- `Sun 13 Dec 2026, night`: step 14a done. The architecture page describes what the code does today,
  with known limits and what is not built. Checked by following the README in a fresh copy of the
  repo: install, demo, the sample addresses, the daily limit, type check, lint, 382 tests and the
  build all work with no keys. The diagram was drawn in a browser and the cost query was run on a
  local Postgres. Not followed: the "Run it for real" part, because it needs the keys. Measured cost
  is now 14b. **Waiting on Abdullah:** the env values. Next to build: step 15, the tracker.
- `Sun 13 Dec 2026, night`: step 15 done on invented answers. A buyer can take the tracker from the
  paywall or after the fix list, sees a line of their count, can check again once a day, and can
  change their card or cancel. 413 tests pass, 31 of them new, and the build works. Walked in the
  browser at 1440 and 375 px: buying it first, adding it to a bought report, checking again, the
  failed card, repairing it, and ending it. The daily call answers 401 without the secret. Not
  tried: real Stripe and its portal (15b), and Vercel's own daily call, which only runs once the
  site is live. **Waiting on Abdullah:** the env values, the sixth migration
  (`20261214090000_tracker.sql`), and the portal settings in Stripe's test mode.
- `Sun 13 Dec 2026, night`: step 16 done. `/admin` shows what is left of each sale, what each kind of
  check and each assistant costs, and the whole cost of the latest 25 reports.
  446 tests pass, 33 of them new, and the build works.
  Walked in the browser at 1440, 768 and 375 px: a wrong word, the empty page, the page with a
  tracker and a failed check, and signing out. The amounts were invented, so no real margin is known
  yet. **Waiting on Abdullah:** a seventh migration (`20261214120000_costs.sql`) and, to
  open the page, `ADMIN_TOKEN`.
- `Mon 14 Dec 2026, 03:20`: **first real free reports,** on the hosted database with real ChatGPT.
  cal.com: named in 2 of 5 answers, 31 seconds. buttondown.com: 1 of 5. They worked, and showed six
  things invented answers never could. All are fixed, with tests (470 pass):
  1. A connection that stalls now and then ended a first check. Websites and reads from the database
     are now given up early and tried once more. Saving is never repeated.
  2. "Calendly Free" was counted as another business than Calendly.
  3. "How do A, B and C compare" was asked, which nobody but A, B and C can win.
  4. Tables, which real answers are full of, came out as lists of commas.
  5. One price page was counted five times, because of partner codes in its address.
  6. We said "read" and "used" about every page the searches returned, and "none was yours" about a
     business with pages on a second address.
  Not proven: a plan name in a new real answer, and the cleaner page count (both only in tests).
  Still open: the real cost (14b), which Abdullah can read at `/admin`, then Claude, Gemini and Stripe.
- `Mon 14 Dec 2026, 20:20`: **step 11b done: first real purchase.** On the local production build, with
  `stripe listen` running, the test card paid $19 for the buttondown.com report. The signed event
  arrived, the report unlocked in place and the 82 seconds of work ended with five things to fix.
  Result: 9 of 43 answers, because Gemini was overloaded and lost 17. After the fix below, "Ask again
  what failed" brought it to 11 of 59 (ChatGPT 4 of 20, Claude 5 of 20, Gemini 2 of 19). Fixed, with
  tests (477 pass):
  1. A busy assistant was dropped for the whole run after 3 failures. What it missed is now asked
     again after 10 and after 30 seconds.
  2. "Kit (formerly ConvertKit)" and "ConvertKit (now Kit)" were counted as other businesses than Kit.
  3. While asking again, the headline named all three assistants. It now names the ones being asked.
  **Waiting on Abdullah:** billing on the Gemini key. It is on the free tier, which allows 15
  questions a minute, and one report asks 20. Also the real cost from `/admin` (14b), and the customer
  portal settings for 15b. Seen on the checkout page: Stripe offers the price in local currency
  first, so a buyer in Pakistan sees rupees before dollars.
- `Mon 14 Dec 2026, 23:32`: **step 15b, the tracker with real Stripe, nearly done.** On the production
  build the test card subscribed for $29 a month, both signed events were applied, "Check again now"
  took 77 seconds and the line went from 11 of 59 to 17 of 60. Gemini refused three questions on its
  free tier and answered all three in the next round, so the fix from 11b works for real. The billing
  page opened and cancelled at the end of the month. Fixed, with tests (485 pass):
  1. The page did not show that the tracker was cancelled, and still promised more checks. Stripe
     sends `cancel_at` for this and leaves `cancel_at_period_end` false, so both are read.
  2. The payment can reach us before the buyer is back. They then landed at the top of the page with
     no word about what they bought.
  3. The headline changed the order of the assistants while the answers came in.
  **Waiting on Abdullah:** the eighth migration (`20261214200000_tracker_end.sql`). It must run
  before the new version does. Then: cancel, keep and end it once more with real Stripe, and tick 15b.
- `Mon 14 Dec 2026, 23:41`: **step 15b done.** The eighth migration is applied. With real Stripe in test
  mode: the cancellation was taken back, made again (the page says 14 January 2027, the same day as
  Stripe), and then the subscription was ended. The tracker closed, the $19 report stayed open and
  the offer came back. Subscribing again landed at the trend with "Payment confirmed". That time the
  invoice event came before the checkout event, and the result was still right. Not tried: a renewal
  after a month, a card that fails at renewal (both only in tests), and Vercel's daily call, which
  needs the live site. Still open: the real cost (14b), then the sample report (10b).
- `Tue 15 Dec 2026, 08:17`: **design pass done on every page.** Landing page, free and full report,
  tracker, checkout wait, costs, not found and the failure states were looked at in the demo, and
  the real Buttondown report on the production build, in a mix of 375, 768 and 1440 px and both
  themes. New: answer map, contents line, question filter, footer, icon, print version, the full
  report shown on the landing page, and an offer at the end of a free report. Fixed: the error sat
  far from the field on a phone, no visible focus on the field, a wrong claim about web search, and
  two checks on one day that looked the same. No sideways scroll at any of the three widths.
  Typecheck, lint, 490 tests and the production build pass. Next: Abdullah walks through it, then
  step 20a.
- `Tue 15 Dec 2026, 10:23`: **the site around the product.** After Abdullah's look at it: new landing
  page that fills a wide screen, header, footer, questions, `/example`, `/contact`, `/reports`,
  `/privacy`, `/terms`, messages at `/admin`, and no more white bars in the plans or the offer. In
  the demo: an empty form is refused with the field in view, a message arrives at `/admin`, a free
  check and a purchase work and both appear under "Your reports". Looked at in a mix of 375, 768, 1440
  and 2560 px and both themes. No sideways scroll. Typecheck, lint, 510 tests and the production
  build pass. **Waiting on Abdullah:** the ninth migration
  (`20261215180000_messages_and_own_reports.sql`). Until it has run, sending a message and "Your
  reports" fail on the real database, and the costs page says that it cannot read the messages.
- `Tue 15 Dec 2026, 10:46`: **the ninth migration is applied, and the new pages work on the real database.** On
  the production build: "Your reports" lists the real Buttondown purchase with 17 of 60, and a test
  message from the contact page was accepted and saved. Still open: Abdullah reads it at `/admin`
  with the owner's word, and runs `check:database` once more, because there is a new table.
- `Tue 15 Dec 2026, 11:14`: **security and code review done, see `REVIEW.md`.** The running app was attacked as a
  stranger, and a second reviewer read the whole code on its own. One blocker: a made-up report
  address with a made-up cookie could freeze the server. Fixed, with five other findings: paid work
  without a spending limit, the limit that did not see reports under way, answers lost on one failed
  save, work offered past the time of a request, and unlimited guessing of the owner's word. All
  with tests. Attacks repeated on the new build. Typecheck, lint, 527 tests and the build pass.
  **Waiting on Abdullah:** the tenth migration (`20261215190000_budget_reserve.sql`). The app works
  without it, only with the older, softer limit. Check on the live site in step 20a: a request with
  a made-up `x-forwarded-for` must still count for the real network, and `CRON_SECRET` must be set.
- `Tue 15 Dec 2026, 12:16`: **our payment records now repair themselves from Stripe.** Three parts: the page
  asks Stripe when the event is late, the daily call compares both sides, and a full refund closes a
  report. Tried in Stripe's test mode with no listener running: the payment's event was lost, and the
  report opened by itself within about ten seconds. Typecheck, lint, 546 tests and the build pass.
  **Waiting on Abdullah:** the eleventh migration (`20261215200000_payment_records.sql`, for the daily
  comparison) and `stripe login`, because the Stripe CLI answers "Permission denied". Not tried yet
  against Stripe itself: a refund and the daily comparison.
- `Wed 16 Dec 2026, 04:35`: **refunds tried in Stripe's test mode, on the production build.** $5 back of $19: the
  report stayed open. The other $14: it closed within seconds, the page went back to the 5 free
  questions and the paid ones are not in it. The same browser bought again and it opened. The daily
  comparison could not run: the database has no `get_payment_records`, so the eleventh migration is
  still to be applied. The daily call logged that and answered normally. Left ready for the next try:
  a second payment refunded with no listener running, so our copy says paid and Stripe says refunded.
  After a new `stripe login` the Stripe CLI needs `stripe switch` once, or it says "Permission denied".
- `Wed 16 Dec 2026, 04:42`: **the daily comparison works on the real database.** The eleventh migration is applied. A
  payment had been refunded with no listener running, so our copy said paid. The daily call corrected
  that one record in 3 seconds and the report closed. The active tracker stayed as it was, and a
  second call corrected nothing. All three payment repairs are now tried against Stripe's test mode.
  Next: Abdullah's walkthrough, then step 20a on their word.
- `Wed 16 Dec 2026, 05:30`: **three fixes from walking through the product.** The fix list names the lists to get on,
  a buyer is asked to save the private link, and the demo prepares its pages first (33 s from
  nothing, then the first request took 14 ms). Tried with real models on the production build: a
  full Buttondown report bought with Stripe's test card starts with "Ask to be included in the
  comparison lists", with links to three of them. Two faults found on the way and fixed: a list about
  something else counted, and the count behind the fix was too high. Also fixed: the header links
  broke over two lines at 1024 px. 566 tests pass. Next: step 20a on Abdullah's word.
- `Wed 16 Dec 2026, 05:55`: **step 20a started.** Abdullah chose the GitHub account and the name `mentioned`, public.
  Before the first push the email address in all commits was replaced with GitHub's private one, on
  their word. Content, dates and messages are the same; the commit ids changed.
- `Wed 16 Dec 2026, 08:05`: **live at https://getmentioned.vercel.app.** GitHub's first run of the checks found that
  a build with no settings stopped at `/reports`; fixed. Tried on the live address as a stranger: a
  free report in 30 seconds with the answers arriving one by one, a full report bought with Stripe's
  test card that opened by itself and finished in about a minute (18 of 60), the same address
  opened without the buyer's cookie (only the free part), a made-up checkout id (opens nothing), and
  a refund in Stripe that closed the report within seconds. PostHog accepts our events (200). Not
  tried live: a tracker, the daily call with its secret, a made-up network address. Next: step 21.
- `Wed 16 Dec 2026, 08:19`: **every journey walked again,** in the demo and on the live address; results in
  `TESTING.md`. The test card left the sales block and now helps only somebody who came back without
  paying. Two things are open and both are settings in Stripe: the billing page lets a subscriber
  switch to a leftover $10 plan, and the tracker's text there is an internal note. Next: those two,
  then the Loom and the note, which are Abdullah's own.
- `Wed 16 Dec 2026, 08:26`: **both Stripe settings fixed** in the sandbox, on Abdullah's word: no plan switching, and a
  proper text for the tracker. Also tried live: taking a cancellation back, and a tracker that ends,
  which closes the report. Next: the Loom and the note.
