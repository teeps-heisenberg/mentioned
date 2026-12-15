# 8x Play Engineer assessment: "Build and monetise your own product"

I am Abdullah Malik. This repo is my 72-hour take-home for the **Play Engineer** role at **8x**.
The window started when I pressed Start; 8x records when I submit. The brief is in
`brief/BRIEF.md` (I paste it there). Read it in full before anything else.

## What 8x will look at

They score more than the product. Assume every one of these is read by a person:

1. **The live product** (a public URL that works for a stranger, including the paid path).
2. **The Git history** (small, honest commits over the window, readable messages).
3. **How I work with the coding agent** (this session's transcript may be shared; work like it will be read).
4. **The architecture and product decisions** (`DECISIONS.md`: what I took from the reference product,
   what I changed, what I cut, and why).
5. **A Loom walkthrough** (camera on, my voice) and **a note in my own words**.

Their popup: *"Use the product as your reference, not your blueprint. A pixel-for-pixel copy tells
us very little. Show us what you would change, what you would cut and how you would make it better
to use."* So every feature needs a reason, and copying is a mistake.

## Working rules (non-negotiable)

- **Verify, never assume.** Before using any library, API, CLI flag or config option, check the
  installed version (`package.json`, `npm ls <pkg>`, `<cli> --version`) and read the current
  official docs for that version. If you cannot verify something, say so and mark it
  `UNVERIFIED` in the relevant file instead of guessing. Never invent an API, env var name, price
  or metric.
- **Read before you write.** Open the files you are about to change. Confirm a symbol exists
  before calling it. After every change, run the check that proves it (typecheck, test, build,
  or a real request) and report the real output.
- **Ask, don't guess, on product calls.** If the brief is ambiguous and the answer changes what
  gets built, ask me with concrete options. Small reversible choices: decide, and log them in
  `DECISIONS.md`.
- **Scope to the clock.** A small product that works end to end, including payment, beats a big
  one that half works. Cut early, and write the cut in `DECISIONS.md`.
- **Plain English** in UI copy, commits, README and notes. No em dashes anywhere.
- **Leave settled things alone.** Do not refactor or restyle what the current task does not need.

## Security and secrets

- Never read, print, copy or commit `.env*` files (`.env.example` is fine: names only, no values).
  I set real values myself, locally and in the Vercel dashboard.
- Never paste a key, token or password into code, a commit, a log, a README or the chat.
- Stage explicit paths only. Never `git add -A` / `git add .`. Run `bash scripts/guard-secrets.sh .`
  before every commit.
- Never `git push --force`. I push; you may run `git push` only when I ask.
- Server-only secrets (Stripe secret key, Supabase service-role key, webhook secrets) never reach
  the browser bundle. Only `NEXT_PUBLIC_*` values are public, and nothing secret goes there.
- Every Supabase table in `public` has Row Level Security enabled with explicit policies.
- Payments: Stripe is the source of truth. Grant access only from what Stripe itself says: the
  verified webhook, or our server asking Stripe directly. Never from the redirect URL alone. Verify
  webhook signatures and make every way of granting idempotent.
- New dependencies: only well-known packages, exact name checked on npm, lockfile committed.

A hook in `.claude/hooks/guard.js` enforces the worst of these. If it blocks you, do not work
around it; tell me what you were trying to do.

## Payments note

Stripe does not onboard businesses based in Pakistan, so this build uses **Stripe in test mode**
unless I say otherwise. The paid path must still work end to end with Stripe's test card, and the
note to 8x says so plainly.

## Default stack (confirm against the brief first)

Next.js (App Router) + TypeScript, Supabase (auth + Postgres with RLS), Stripe (Checkout +
webhooks), PostHog (product analytics), deployed on Vercel. If the brief names a different stack,
the brief wins. Check the versions that actually get installed; do not rely on memory.

## Workflow (skills in `.claude/skills/`)

1. `/8x-plan`: read the brief and the reference product, then write `PLAN.md` and
   `DECISIONS.md`. No product code.
2. `/8x-build`: build `PLAN.md` step by step, test-first where there is logic, one small commit
   per green step.
3. `/8x-qa`: walk every user journey in a real browser (Playwright), including sign-up and payment,
   at desktop and phone width, and write `TESTING.md` with real results.
4. `/8x-review`: security and quality review of the whole repo before submitting; verified findings only.
5. `/8x-ship`: deploy, smoke-test the live URL as a stranger, finish the README, and draft the Loom
   script and the submission note for me to edit.

Keep `PLAN.md`'s progress log current so a fresh session can resume from it after `/clear`.
