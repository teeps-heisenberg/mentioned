---
name: 8x-qa
description: Step 3 of the 8x take-home. Writes a click-path checklist from PLAN.md and the real diff, then walks every user journey in a real browser (Playwright MCP) on localhost and on the live URL, including sign-up, the core action, the paywall and a Stripe test-mode payment, at desktop and phone width, and records real PASS/FAIL results with screenshots in TESTING.md. Use after /8x-build, when the user asks to test the product, or invokes /8x-qa.
---

# /8x-qa: prove it works for a stranger

Adapted from the mePro `/mepro-qa` skill: click-paths with expected results, negative cases,
data where the default would hide the bug, and real results only.

## Hard rules

- Real results only. A row is PASS only when you saw it pass in this session; otherwise
  NOT RUN, with the reason.
- Test mode only for payments. Never enter a real card.
- Never read `.env*`. Test accounts use addresses like `qa+<role>-<n>@example.com` (or a domain the
  user names) so they are easy to find and delete; list them in `TESTING.md`, never real people.
- If Claude cannot finish a sign-in (email link, OAuth consent), ask the user to do that one step,
  then continue.

## 1. Write the checklist

Sources: `PLAN.md` (acceptance criteria, brief checklist), `DECISIONS.md`, and the real code
(`git log --oneline`, `git diff --stat <first commit>..HEAD`). Write `TESTING.md` from
`${CLAUDE_SKILL_DIR}/references/testing-template.md`:

- Every row is a click-path with an expected result: "Signed out, open /app: redirected to /login."
- **The money path end to end:** paywall shown at the right moment, Checkout opens, test card pays,
  the webhook grants access, the paid feature unlocks, and a page refresh keeps it. Then the
  negatives: cancel at Checkout keeps the user unpaid; opening `/success` directly grants nothing;
  a declined test card (`4000 0000 0000 0002`) shows a clear message.
- **Two users:** user B cannot see or change user A's data (RLS), by UI and by a direct API call.
- **Empty, loading and error states** for each main screen, and one long-text case.
- **Phone width (375 px) and desktop (1440 px)** for the landing page, the core screen and the paywall.
- **Analytics:** each funnel event appears once per action in PostHog Live events.
- Leave out what a unit test already proves; record the automated suites with their real results.

## 2. Walk it

Locally first, then on the **live URL** (the version 8x will open). For each row: do it in the
browser, take a screenshot into `qa/` when it shows a screen state, and mark PASS / FAIL / NOT RUN
with a one-line note.

A FAIL gets: the exact steps, what happened, what should have happened, and the likely file.
Fix only with the user's go-ahead, through `/8x-build` discipline (test, gate, commit), then re-run
that row and its neighbours.

## 3. Hand back

The table of results, the screenshots folder, the test accounts made, and any FAIL still open.
Offer `/8x-review`.
