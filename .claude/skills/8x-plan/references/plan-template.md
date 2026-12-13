# PLAN: <product name>

- **Assessment:** 8x Play Engineer, "Build and monetise your own product"
- **Started:** <date time PKT> · **Due:** <date time PKT> · **Hours left at planning:** <n>
- **Status:** planning | building | QA | review | shipped

## Brief checklist

Every requirement and deliverable from `brief/BRIEF.md`, verbatim or close to it.

- [ ] Live product link (works for a stranger, incl. the paid path)
- [ ] Code repository link
- [ ] Loom walkthrough (camera on, voiceover)
- [ ] A note in my own words
- [ ] <each explicit requirement from the brief>

## The product in one sentence

Who it is for, the one job it does, and why they pay.

## Environment (real output, not assumed)

| Tool / package | Version | How checked |
|---|---|---|
| node | | `node -v` |
| next | | `npm view next version` / package.json |
| @supabase/supabase-js | | |
| stripe | | |
| posthog-js | | |

Accounts confirmed by the user: GitHub / Vercel / Supabase / Stripe (test) / PostHog / Loom.

## Architecture

- **Routes and screens:** `/`, `/login`, `/app`, `/pricing`, ... with one line each.
- **Data model:** each table, its columns, and its RLS policies (who can select/insert/update/delete).
- **Payments:** product and price in Stripe test mode, Checkout session creation (server), webhook
  route, signature verification, idempotency key, how access is granted and revoked.
- **Analytics:** the funnel events with names and properties (e.g. `signed_up`, `core_action_done`,
  `paywall_viewed`, `checkout_started`, `payment_succeeded`).
- **Env var names** (values never written here): list for `.env.example`.

## Plan

Ordered, each step small, independently checkable, and one commit.

- [ ] 1. Scaffold, typecheck and deploy an empty app to Vercel (proves the pipeline on hour one).
- [ ] 2. ...

## Tests

Name the files and the cases. Logic gets a test first (pricing rules, access checks, webhook handling).

- [ ] `src/lib/<x>.test.ts`: cases ...
- [ ] Webhook: valid signature grants access once; replayed event does not double-grant; bad signature is rejected.
- [ ] RLS: user B cannot read or change user A's rows.

## Time budget

| Block | Hours | What must be true at the end |
|---|---|---|
| Day 1 | | core loop works locally, deployed skeleton |
| Day 2 | | payment end to end on the live URL, analytics firing |
| Day 3 | | QA, review, README, Loom, note, submit |

## Cut line (in order, if time runs short)

1. ...

## Acceptance criteria

- [ ] Testable statements, one per line. These become `/8x-qa`'s checklist.

## Out of scope

## Progress log

- `<date time>`: plan written
