# Mentioned (working name): product spec for the 8x build

Save as `D:\8x\brief\PRODUCT-SPEC.md` (replace any earlier spec). Built from scratch in this repo.

## One sentence

Type your website, and in under a minute see whether ChatGPT, Claude and Gemini recommend your
business when buyers ask, who they recommend instead, and what to fix.

## Why now (VERIFY every claim with dated, credible sources before publishing)

Buyers increasingly ask AI assistants "what is the best X for Y" instead of searching Google. A
business cannot see whether it is being recommended: there is no "page one" to look at. Tools for
this exist for enterprise marketing teams at high monthly prices (verify: for example Profound,
Peec AI, Otterly.AI, and what each charges today). Small businesses, indie founders and agencies
have nothing simple and cheap.

## Why this is not "just ask ChatGPT"

One chat gives one answer from one model, once. The product's value is what a chat cannot do:
- many buyer-style questions, run across several models, the same way every time;
- a measured score (how often you are mentioned, in what position, against which competitors);
- the same check repeated weekly, with a trend line and alerts when you drop;
- the sources the models cited, so you know which pages to get listed on.

Be honest in the product: answers from model APIs can differ from the consumer apps, and answers
vary between runs. Show the method (models, date, questions, number of runs) on every report.

## The first minute (the judged moment)

1. Landing: one headline, one input: "Enter your website". A "Try with an example" chip. No sign-up.
2. Within seconds: "We read your site: you are <what the business does> for <who>". The user can
   correct this in one click. We generate 5 questions a real buyer would ask (shown as they run).
3. Results stream in live, question by question: the AI's answer with your brand highlighted (or
   "not mentioned"), and the competitors named instead.
4. The score card: "AI visibility: 2 of 5 answers mention you. Top recommended instead: A, B, C."
   This is the moment of value, and it is shareable (public report link, social preview image).

## Features (build in this order)

1. **Site reader.** Fetch the URL server-side (handle failures, fall back to "describe your
   business"). Extract: what it sells, to whom, category, location if local, brand name variants.
2. **Buyer question generator.** 5 free questions (20 on paid), a mix of "best X for Y",
   comparisons, "alternatives to <competitor>", and local intent when relevant. Editable.
3. **Multi-model runner.** Run each question on the models (free: one model; paid: ChatGPT, Claude
   and Gemini via their official APIs, with web search/grounding on where the API offers it;
   verify current options and prices in official docs). Stream results. Cache by question and day.
4. **Mention analysis.** Detect brand mentions (with name variants), position in the answer,
   sentiment of the mention, competitors named, and cited source URLs. Structured output, tested.
5. **Score and report page.** Visibility score, per-question results, competitor leaderboard
   ("share of AI answers"), sources the models relied on. Public share link with an OG image.
6. **Fix list (paid).** Concrete, prioritised actions tied to the findings: sources that models
   cite where you are absent (directories, review sites, comparison articles), missing facts on
   your own site that the questions need (pricing, use cases, comparisons), and page suggestions.
   No guaranteed-ranking promises.
7. **Weekly tracking (paid).** Scheduled re-runs (cron), a trend chart, and an email when the
   score changes or a new competitor appears.
8. **Competitor compare (paid).** Add up to 3 competitors; side-by-side share of answers.

## Monetisation (built into the product)

- **Free:** one audit, 5 questions, one model, score plus results; fix list and other models shown
  blurred with what they contain.
- **Full report, $19 one-off:** 20 questions, 3 models, fix list, competitor leaderboard, PDF.
- **Tracker, $29 a month:** everything, re-run weekly, trend, alerts, 3 competitors.
- Paywall at the moment of need: right under the free score ("See all 3 models and how to fix
  this"). Stripe Checkout in test mode, both products, access granted only by the verified,
  idempotent webhook.
- Measure real model cost per audit, show it on an admin page, and set free limits (per-IP and
  per-domain rate limits, caching) so free audits cannot be abused.

## Accounts, analytics, trust

- Magic-link sign-in only when saving a report or paying; the anonymous audit carries over.
- PostHog funnel: landed, url_submitted, business_confirmed, first_result_seen, score_viewed,
  report_shared, paywall_viewed, checkout_started, payment_succeeded, tracker_enabled.
- Method and limits stated on every report. No fake numbers: every figure comes from a stored run.

## First 100 paying users (for the note; build the lead magnet into the product)

The free audit is the outreach: run audits for a list of small SaaS and local businesses and send
each founder their own public report link ("Claude recommends 3 of your competitors, not you").
Plus agencies (white-label reports), indie-founder communities and build-in-public posts of
interesting audits.

## Quality bar and stack

Live on Vercel from hour one; phone and desktop; loading, empty and error states (site will not
load, model timeout, rate limit); one automated test per piece of logic (mention detection,
scoring, paywall access, webhook). Next.js (App Router) + TypeScript + Tailwind, Supabase (auth,
Postgres with RLS), official OpenAI, Anthropic and Google model APIs, Stripe test mode, PostHog,
Vercel cron. Verify versions and docs before use.
