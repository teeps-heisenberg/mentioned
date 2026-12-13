# Design and user experience guide

Save as `D:\8x\brief\DESIGN.md`. 8x judges "a clear, polished user experience" first. Treat design
as a feature with its own gate: no screen is done until it passes the checklist at the bottom.

## Principles

1. **One job per screen.** Landing has one input and one button. The report has one headline number.
2. **Show the product working, not a description of it.** The results streaming in live are the
   onboarding. No tours, no tooltips needed to understand it.
3. **Never a blank wait.** From the moment the user submits, something visible happens within one
   second: the site being read, each question appearing, each model "thinking", each answer landing.
4. **Plain words.** "ChatGPT did not mention you" beats "0% share of voice". No jargon, no hype.
5. **Honest.** Real numbers from stored runs only. Method and date visible on every report.

## Visual system (decide once, write it in `docs/DESIGN-SYSTEM.md`, then never improvise)

- Tailwind with design tokens as CSS variables: one neutral scale, one accent colour, and three
  status colours (mentioned / not mentioned / could not check). Light and dark themes.
- One typeface family for UI (a clean sans, self-hosted through next/font), one mono for data.
  A type scale of at most six sizes. Generous line height, 60 to 75 character line length.
- 4 px spacing grid; consistent radius and one shadow level. Whitespace over borders.
- Components from shadcn/ui (VERIFY current install steps), restyled to the tokens, so
  accessibility and keyboard behaviour come built in.
- Motion: short and purposeful (150 to 250 ms): answers fading in as they arrive, the score
  counting up once. Respect `prefers-reduced-motion`.
- No stock illustrations, no gradient soup, no emoji as icons. One icon set (lucide).

## The key screens

- **Landing:** headline that says the outcome, the URL input with an example chip, and below the
  fold a real sample report. Nothing else competes with the input.
- **Running audit:** the business summary ("We think you are ...", editable), then the questions
  as cards; each card shows the model badges filling in as answers arrive, with the brand
  highlighted in the answer text.
- **Report:** the score as the hero ("Mentioned in 2 of 5 answers"), who was recommended instead,
  per-question detail that expands, sources cited. Then the paywall block: the locked sections are
  visible but blurred, each labelled with what it contains, one clear button and the price.
- **Pricing and checkout return:** two options side by side, what each unlocks in plain words;
  after payment, the locked sections unlock in place (no dead-end "thank you" page).
- **Share:** a public report page and an Open Graph image that shows the score, so a shared link
  looks good in a chat or on social media.

## States every screen must have

Loading (skeletons shaped like the content), empty, partial (some models failed), error with a
next step ("We could not load that site. Describe your business instead"), and success. Rate limit
and budget-cap messages are friendly and say when to try again.

## Quality gate for each screen (check in the browser, with screenshots in `qa/`)

- [ ] Understandable in five seconds by someone who has never seen it (state the one thing it says)
- [ ] 375 px, 768 px and 1440 px widths: no overflow, no cramped taps (targets at least 44 px)
- [ ] Keyboard only: every action reachable, visible focus ring, sensible order
- [ ] Contrast meets WCAG AA; status never shown by colour alone
- [ ] Long content: a 60-character business name, a very long answer, 8 competitors
- [ ] Slow network: nothing jumps when content arrives (no layout shift)
- [ ] Lighthouse on the landing page: record performance and accessibility scores; fix what is cheap
- [ ] Copy read aloud once: no jargon, no em dashes, no filler

After building each key screen, take screenshots at phone and desktop width, look at them
critically, list what a designer would fix, and fix it before moving on. Show Abdullah the
screenshots at each milestone.
