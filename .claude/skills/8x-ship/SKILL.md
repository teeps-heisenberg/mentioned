---
name: 8x-ship
description: Step 5 of the 8x take-home. Confirms the live deployment matches the final commit, smoke-tests the live URL as a stranger, finishes README.md and DECISIONS.md, and drafts the Loom walkthrough script and the submission note for the user to edit and record in their own words. Never submits anything. Use when the build is done and reviewed, when the user says "ship it" or "prepare the submission", or invokes /8x-ship.
---

# /8x-ship: live, documented, ready to submit

Draws on the mePro `/mepro-demo-video` and release-notes skills: a storyboard before recording,
the audience decides the script, and the note says what changed and why in plain words.

## Hard rules

- The user submits on 8x, records the Loom (camera on, their own voice) and edits the note. You draft.
- Everything written must be true and match the code. No em dashes.
- Never read `.env*`; ask the user to confirm production env vars are set in Vercel, by name.

## 1. Live equals latest

- `git log -1 --format=%H` and the Vercel deployment for that commit (dashboard or
  `npx vercel ls`): they must match. If not, ask the user to push or redeploy.
- Smoke test the live URL in a fresh browser context (signed out, no cookies): landing loads with no
  console errors, sign-up works, the core action works, the paywall shows, a test-mode payment
  unlocks the paid feature. Record the result in `TESTING.md` (Live column).
- If anything on the live site needs a test account or test card, put it in the note for 8x.

## 2. README.md and DECISIONS.md

README sections: what it is (one paragraph), live link, how to use it (including the Stripe test
card), how to run it locally, env var names (no values), architecture (one short diagram or list),
tests and how to run them, and **What I would do next**.

DECISIONS.md must read well on its own: the reference product teardown, the keep / change / cut /
add table with reasons, pricing and paywall reasoning, the analytics funnel, and the trade-offs made
for the 72-hour window.

## 3. Loom script (5 to 10 minutes, camera on, aim for 7)

The brief asks for 5 to 10 minutes: walk through as a new user, show where and how it makes
money, explain the key decisions and what comes next. The link must open without requesting access.

Write `submission/LOOM-SCRIPT.md` as a storyboard: scene, what is on screen, what to say. Order:

1. Who I am, the product in one sentence, and why now (30 s).
2. Live demo of the core loop as a new user, from first open to the moment of value (2 min).
3. Where and how it makes money: the paywall, the price, a test payment, what unlocks (90 s).
4. The existing products in this category (the brief gave no single reference product) and the
   three biggest things I changed or cut, and why (60 s).
5. Under the hood: architecture, how payment access is granted safely, RLS, analytics funnel (60 s).
6. How I worked with the coding agent: plan, test-first, review, and where I overruled it (30 s).
7. What I would build next, and what I would measure (30 s).

## 4. The note

Draft `submission/NOTE.md` in the user's voice, short. The brief requires these four sections, so
each gets its own heading:

1. **The idea:** what it is, who it is for, and why now (dated sources from `DECISIONS.md`).
2. **The user journey:** the path from first open to the moment of value.
3. **Monetisation:** pricing, where the paywall sits, and why users will pay.
4. **Getting the first 100 paying users:** how I would do it.

Then, briefly: the live link and the Stripe test card, the decisions that matter most, what is
unfinished and why, and how to reach them. The user rewrites it in their own words before sending.

## 5. Hand back

The live URL, the repo URL, the final commit, the checklist from `PLAN.md` with every item ticked or
explained, and the two drafts. Remind the user: record the Loom, edit the note, paste the links into
8x, and submit before the deadline.
