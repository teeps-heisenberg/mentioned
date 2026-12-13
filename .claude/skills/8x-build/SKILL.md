---
name: 8x-build
description: Step 2 of the 8x take-home. Builds what PLAN.md describes, one step at a time, test-first where there is logic, verifying every library call against the installed version, and makes one small explicit-path commit per green step after the secret guard passes. Use after /8x-plan, when the user says "build the plan" or "continue building", or invokes /8x-build.
---

# /8x-build: plan to working product

Adapted from the mePro `/mepro-implement` skill. One difference on purpose: mePro leaves work
uncommitted for manual testing, but 8x reviews the Git history, so here every green step becomes
one small, honest commit.

## Hard rules

- Read `CLAUDE.md` and `PLAN.md` first. No `PLAN.md`: stop and point to `/8x-plan`; never invent one.
- Verify before use: check the installed version of any package you call (`npm ls <pkg>`), and read
  its official docs for that version when you are not certain of an API. If docs and memory
  disagree, docs win. Write what you checked in the commit body when it mattered.
- Never read or write `.env*` (except `.env.example`, names only). Ask the user to add a value.
- Stage explicit paths only, run `bash scripts/guard-secrets.sh .`, then commit. Never `--no-verify`,
  never `git push --force`. Push only when the user asks.
- Leave settled behaviour alone: do not restyle or refactor what the step does not need.

## Gotchas (carry over from real incidents)

- **Builds that do not type-check.** `next build` can pass with type errors in some setups; run
  `npx tsc --noEmit` (or the project's typecheck script) as the type gate.
- **Server secrets in the client bundle.** Anything imported by a client component ships to the
  browser. Keep Stripe and Supabase service-role clients in server-only modules (`import "server-only"`).
- **Access granted on the success redirect.** A user can open `/success` without paying. Grant
  access only from the verified Stripe webhook, and make the handler idempotent (store the event id).
- **RLS forgotten on a new table.** Every new table gets `enable row level security` plus explicit
  policies in the same migration, and a test that another user cannot read it.
- **Line endings.** Edit in place; do not rewrite whole files, or the diff shows every line changed.
- **No em dashes** in UI copy, comments or commits.

## Design steps (anything a user sees)

Design is judged first. Before the first UI edit of a session, load the design skills named in
`PLAN.md` under "Design process" (`impeccable`, `ui-ux-pro-max`, `frontend-design`, and
`ui-styling`, `design-system`, `dataviz` when the step needs them) and read `PRODUCT.md` and
`DESIGN.md`. Read impeccable's `reference/craft-floor.md` immediately before each UI edit.
No `DESIGN.md` yet: run step 2 of the plan first; never improvise a look. A UI step is green
only after you have looked at the rendered screen at 375 and 1440 px and fixed what you saw.

## 1. Orient

- Read `PLAN.md`, the brief checklist and the progress log. Resume from the first unticked step.
- `git status --short --branch`: if there is uncommitted work you did not make, say so and leave it.
- Resolve any `UNVERIFIED` item before building the step that depends on it.

## 2. Build, step by step

For each numbered step:

1. **Test first where it carries logic** (pricing, access checks, webhook handling, data rules):
   write the failing test, then the code. Wiring, styling and copy skip this; say so.
2. Implement the smallest thing that passes.
3. Run the gates for what you touched: typecheck, the relevant tests, and `npm run build` when
   routes or config changed. Report the real result in one line.
4. **Prove it in the running app** when the step is user-facing: start the dev server, exercise the
   path (Playwright MCP or a real request), and look at the result. A passing unit test is not proof
   that the screen works.
5. Commit: `git add <explicit paths>`, `bash scripts/guard-secrets.sh .`, then
   `git commit -m "<type>(<area>): <what and why, plain English>"`. One step, one commit.
6. Tick the step in `PLAN.md`, add a progress-log line with the time, and log any product decision
   or cut in `DECISIONS.md` with its reason.

**Deploying follows `PLAN.md`.** The default is to deploy an empty app in step 1 and again after
each milestone. If `PLAN.md` says the deploy waits (as it does since 13 Dec), do not create a
GitHub remote or a Vercel project: prove each milestone on the local production build
(`npm run build`, then `npm start`) instead. The user sets env vars himself, locally and later in
the Vercel dashboard; ask by naming the variables (never the values).

**Standards.** `PLAN.md` has an "Engineering standards" section. Read it at the start of every
session; a step that breaks one of its rules is not green.

**Payments in Stripe test mode.** Create the product and price with the user (dashboard or
`stripe` CLI in test mode). Test locally with `stripe listen --forward-to <local webhook route>`
and the test card `4242 4242 4242 4242`. Verify signatures with the raw body.

**Analytics.** Fire the funnel events from `PLAN.md`. Confirm each one arrives in PostHog
(Live events) before ticking the step.

## 3. Keep the session lean

Report passing gates in one line. If the session grows large, bring the progress log up to date,
`/clear`, and resume from `PLAN.md`.

## 4. Stop

Bullets: steps finished, real gate results, the live URL status, what is left against the time
budget, anything cut. Offer `/8x-qa`.
