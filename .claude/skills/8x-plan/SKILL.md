---
name: 8x-plan
description: Step 1 of the 8x take-home. Reads brief/BRIEF.md and every file 8x supplied, studies the reference product, checks the toolchain and accounts, asks the product questions that change the build, and writes PLAN.md and DECISIONS.md. Writes no product code. Use at the start of the assessment, when the user says "plan the assessment" or "read the brief", or invokes /8x-plan.
---

# /8x-plan: brief to plan

Ends at an approved `PLAN.md` and a first `DECISIONS.md`. Writes no product code.
Adapted from the mePro `/mepro-task` skill: read every source, survey before deciding, ask once,
push back, then write a plan a fresh session can build from alone.

## Hard rules

- Read `CLAUDE.md` first. Its working rules and security rules apply to every step here.
- Never plan around a source you have not opened. If something cannot be opened (a gated link, a
  video), mark that part `UNVERIFIED: pending <source>` and ask the user for it.
- No product code, no installs beyond checking versions, no commits.

## 1. Read the brief and everything attached

- `brief/BRIEF.md` in full, word for word. List every explicit requirement, every deliverable
  (live link, repo, Loom, files, note) and every constraint (stack, monetisation, deadline) as a
  checklist at the top of `PLAN.md`. A requirement nobody listed is the one that gets missed.
- Every file in `brief/`: open each image and PDF and write one line on what it shows.
- Note the exact deadline and today's time, and compute the hours left.

## 2. Study the reference product

The brief points at a product to take inspiration from. 8x said: "Use the product as your
reference, not your blueprint."

- Open it in the browser (Playwright MCP if available, otherwise ask the user for screenshots).
  Walk its core loop as a new user: landing, sign-up, the main job it does, where it asks for money.
- Write in `DECISIONS.md` under **Reference product teardown**:
  - the core job it does for the user, in one sentence;
  - the 3 to 5 moments that matter in the core loop;
  - how it makes money (pricing, paywall position, trial);
  - friction you saw, with the screen it happened on;
  - what you will **keep**, **change**, **cut** and **add**, each with a one-line reason tied to
    the user or to revenue. This table is the heart of the submission.
- Never copy its copy, logo, images or layout pixel for pixel.

## 3. Check the toolchain and accounts (verify, do not assume)

Run and record the real output in `PLAN.md` under **Environment**:

```bash
node -v; npm -v; git --version
npx --yes vercel --version || true
npx --yes supabase --version || true
stripe --version || true
gh --version || true
```

Then confirm with the user, in one batched question, which accounts are ready and logged in
(GitHub, Vercel, Supabase, Stripe test mode, PostHog, Loom). Never ask for or handle a key: the
user puts values in `.env.local` and the Vercel dashboard. Write `.env.example` names only once the
stack is decided.

For each framework or SDK the plan relies on, check the current major version on npm
(`npm view <pkg> version`) and read its official docs for that version. Record the versions in
`PLAN.md`. Do not rely on remembered APIs.

## 4. Ask, and push back

Batch questions (at most 4, each with concrete options). Ask only what changes the build:
who the user is, the one core action, the price and the paywall position, what is out of scope.

Push back when the brief or an idea is risky for a 72-hour build (too many features, a payment
model that cannot be tested from Pakistan, a dependency that is hard to deploy): problem, reason,
alternative, in two or three lines. If the user reaffirms, plan what they asked and record the
concern in `DECISIONS.md`.

## 5. Write the plan

`PLAN.md` from `${CLAUDE_SKILL_DIR}/references/plan-template.md`. It must let a fresh session build
the product without this conversation: real routes, real tables with RLS policies, the payment flow
step by step, the analytics events, the time budget per day, and the cut line (what goes if time
runs short, in order).

## 6. Hand back

Bullets: the product in one sentence, the keep/change/cut/add summary, the time budget, anything
`UNVERIFIED`, and the questions still open. Tell the user to review `PLAN.md`, then `/clear` and
run `/8x-build`.
