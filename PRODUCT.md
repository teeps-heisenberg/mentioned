# Product

<!-- impeccable:product-schema 1 -->

Mentioned (working name). Product truth for design work. Visual decisions live in `DESIGN.md`
(written in step 2 of `PLAN.md`); build detail lives in `PLAN.md`; reasons live in `DECISIONS.md`.

## Platform

web

## Stack

Next.js 16 (App Router) with TypeScript, Tailwind CSS 4 and shadcn/ui, deployed on Vercel.
Chosen by Abdullah in `CLAUDE.md` and `brief/ARCHITECTURE.md`.

## Users

**Primary (chosen by Claude on 13 Dec after Abdullah said "think of what is best"; not yet
confirmed by him):** an indie founder or owner of a small software product. They built the thing
themselves, live online, and have just read that buyers now ask AI assistants instead of
searching. They arrive from a link someone posted or sent them, often on a phone, curious and a
little worried, with no budget for a marketing tool and no patience for setup. They want one
answer: "do the assistants recommend me, and if not, who?"

Reason for the choice: the plan for the first 100 paying users is to send founders a link to
their own report, and a $19 one-off is an impulse purchase for this person.

Secondary: owners of local businesses (same job, plainer language needed), and agencies who
forward reports to clients. The copy must work for the local owner too: no jargon.

## Product Purpose

Type your website and, in under a minute, see whether ChatGPT recommends your business when
buyers ask, who it recommends instead, and which sources it used. Success for the user is the
moment they read a real answer to a real buyer question and see their name in it, or see three
competitors and not themselves. Success for the business is that this moment makes the $19 full
report an obvious next step.

## Positioning

Other tools give a marketing team a visibility score from a prompt list they maintain, on a
monthly plan. Mentioned gives an owner the actual questions, the actual answers and the names
recommended instead, from nothing but a website address, with no account. The first paid step is
a one-off report, not a subscription.

## Operating Context

- One page per report at a public, unguessable link. The same page is the live run, the free
  result, the paywall and the unlocked report.
- Results arrive one at a time over about a minute; the wait is the demonstration.
- Reports are shared: pasted into chats and posts, so the link preview matters.
- Paying happens on Stripe's hosted page and the user returns to the same report.

## Capabilities and Constraints

- Free: 5 buyer questions, ChatGPT only, the score, answers, competitors named, sources.
- Full report, $19 once: 20 questions on ChatGPT, Claude and Gemini, a fix list, a three-model
  competitor table.
- Tracker, $29 a month: the full report re-run weekly with a trend.
- Terms to use: "mentioned", "not mentioned", "could not check", "recommended instead",
  "answers", "questions". Terms to avoid: prompts, share of voice, credits, GEO, AEO, visibility
  score as a bare number.
- The headline number is always a count of real answers ("2 of 5"), never an abstract score.
- Every report states its method: models, date, number of questions, number of runs, and that
  answers from the APIs can differ from the apps.
- Locked sections never contain real paid data in the page.
- Payments are Stripe test mode for this build.
- Not decided: the final product name, the sample site used on the landing page.

## Brand Commitments

- Working name: Mentioned.
- Voice: plain, direct, second person. No hype, no jargon, no em dashes. Say what happened:
  "ChatGPT did not mention you."
- Honest by default: real numbers from stored runs only, no promise of ranking.
- Craft reference named by Abdullah: 8x's own site (8x.careers). It sets the level of ambition
  in type, motion and showing the product at work. It is not a look to copy.

## Evidence on Hand

- A real sample report will exist once step 10 of `PLAN.md` is built; until then there is none,
  and nothing on the landing page may pretend to be one.
- Dated sources for "why now" are in `DECISIONS.md`.
- There are no customers, testimonials, logos or usage numbers. Do not invent any.

## Product Principles

1. Show the product working instead of describing it. The live results are the onboarding.
2. Never a blank wait: something visible changes within a second of every action.
3. One job per screen, one headline fact per report.
4. Honest: every figure comes from a stored run, and the method is always visible.
5. The paywall appears at the moment of need and states exactly what is behind it.

## Accessibility & Inclusion

WCAG AA contrast. Status is never shown by colour alone. Every action reachable by keyboard
with a visible focus ring. Touch targets at least 44 px. All motion respects
`prefers-reduced-motion`. Layouts hold at 375, 768 and 1440 px.
