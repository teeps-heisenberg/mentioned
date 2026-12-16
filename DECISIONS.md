# DECISIONS: Mentioned (working name)

What I took from the products that already exist, what I changed, what I cut, and why. Written
at planning time (Sun 13 Dec 2026) and updated as the build goes.

## The idea and why now

Buyers ask AI assistants "what is the best X for Y". A business cannot see whether it is being
recommended: there is no results page to look at. Mentioned answers that for one website in
under a minute.

Evidence, with dates (read 13 Dec 2026 through a fetch tool; re-open before quoting publicly):

- Google, Q2 2026 results, 22 Jul 2026: AI Mode passed 1 billion monthly users.
  https://blog.google/company-news/inside-google/message-ceo/alphabet-earnings-q2-2026/
- ChatGPT at 900 million weekly users, 27 Feb 2026.
  https://techcrunch.com/2026/02/27/chatgpt-reaches-900m-weekly-active-users
- Profound raised $180M at a $1.8bn valuation, 15 Sep 2026.
  https://thenextweb.com/news/profound-180m-series-d-ai-answer-engine-optimisation
- Peec AI: $21M raised, over $4M yearly revenue in 10 months, 17 Nov 2025.
  https://techcrunch.com/2025/11/17/as-ai-search-upends-brand-discovery-peec-ai-hits-4m-arr-and-raises-21m
- HubSpot, Semrush and Ahrefs each now ship a free checker plus a paid tracker (links below).
- Not verified: search trend data and the number of launches in this category.

## Reference product teardown

The 8x brief gave no reference product. The popup still asks for "reference, not blueprint", so
the reference here is the category: the tools that already sell AI visibility.

How this was done, honestly: by reading each product's own site and pricing page on 13 Dec 2026.
I did **not** run their free checkers hands-on (that needs form submissions I had not been asked
to make), and G2 and Capterra blocked reading, so user-reported friction is thin. Prices marked
UNVERIFIED were not visible or were inconsistent.

| Product | Core job | First run for a stranger | Cheapest paid plan | Friction seen on the site |
|---|---|---|---|---|
| Profound (tryprofound.com/pricing) | Daily brand tracking across many answer engines, for enterprises | "Get a Demo" only | Custom. Its FAQ says the $399 and $499 plans were retired in Sep 2026 | No public price, a sales call before any result |
| Peec AI (peec.ai/pricing) | Daily prompt tracking for marketing teams and agencies | Sign up for a trial, approve suggested prompts; docs say insights "within your first week" | $95 a month: 50 prompts, 3 models. Extra model $30 a month | A reviewer (marketermilk.com, 17 Nov 2026) says it does not tell you how to get mentioned more |
| Otterly.AI (otterly.ai/pricing) | Daily prompt monitoring with reports | Sign up, 7-day trial, no card; you write the prompts | €29 a month: 16 prompts, 4 engines. Next tier €189 | Credit maths (2,000 credits = 16 prompts), big jump between tiers |
| AthenaHQ (athenahq.ai/pricing) | Monitor and act, for enterprise teams | Sign up free, or a 10 minute audit, or a demo | Free tier with credits; then $295 a month | Pricing per "AI response" credit; prompt counts not stated |
| HubSpot AEO Grader (hubspot.com/aeo-grader) | Free one-time score for a brand | No account; type company, location, products, industry; a form gates the full report | Free. Paid HubSpot AEO beta $50 a month: 25 prompts, 3 engines | Says results are "based on their training data"; a five-part score, not buyer questions |
| Semrush AI Visibility (semrush.com) | AI visibility inside an SEO suite | Free checker takes a domain, 3 a day | $99 a month standalone per its help page, bundles from $199 on its pricing page: UNVERIFIED which is current | Eight separate reports; Claude not listed |
| Ahrefs Brand Radar (ahrefs.com/brand-radar) | Brand mentions over a pre-collected prompt index | Free checker takes a brand name, no sign-up, top 5 per section | "Starts at $50/mo" for custom prompts; per-tier prices UNVERIFIED | Its FAQ says brands with little search demand get less from the index |
| Exploding Topics checker | 0 to 100 score from 150 queries | No sign-up; brand, URL, category, one competitor | Free | A score, not the answers |
| Frase checker | Domain in, ChatGPT result | Email unlocks the other two engines | Free | Email gate |

**The core job these products do, in one sentence:** tell a marketing team, every day, how
often AI assistants mention their brand across a list of prompts they maintain.

**The moments that matter in their loop:** (1) setting up the brand and the prompt list,
(2) the first dashboard with a visibility number, (3) the competitor comparison, (4) the
sources view, (5) the upgrade when you run out of prompts, models or credits.

**How they make money:** monthly subscriptions sold by prompt count, engine count and credits,
from €29 to several hundred dollars, or enterprise contracts. Free checkers exist as lead
magnets and return a score. None of the ones I read sells a one-off report.

**The gap for a small business owner or indie founder:**

1. They get a score, not the thing itself. None of the free tools I read shows a stranger the
   real buyer questions, the answers and who was recommended instead, without an account.
2. They are asked for a monthly plan before they know if they have a problem.
3. The language is credits, prompts and share of voice, and the next step is missing.

### Keep, change, cut, add

| | What | Why (user or revenue) |
|---|---|---|
| **Keep** | The measured idea: the same questions, several models, a count of mentions | It is what a single chat cannot do, and it is the reason to pay |
| **Keep** | Competitors named instead of you | It is the most motivating line on the page; loss is clearer than a score |
| **Keep** | Sources the models cited | It turns "you are invisible" into "get listed here" |
| **Keep** | Weekly re-checks as the recurring product | Answers change; a repeat check is an honest reason for a subscription |
| **Change** | Setup. They ask you to write or approve a prompt list. We read the website and write the buyer questions ourselves | The first minute is judged. An owner does not know what a "prompt" is |
| **Change** | The headline number. "Mentioned in 2 of 5 answers", not "38 visibility score" | A count of real answers needs no explanation and cannot be doubted |
| **Change** | First result with no account, shown live as each answer lands | The streaming results are the onboarding; nothing to read first |
| **Change** | Pricing. A $19 one-off report before any subscription | An owner will pay once to see the full picture long before they will commit monthly. No competitor I read sells this |
| **Change** | Paying needs no account. Stripe collects the email; the report unlocks in place | Fewer steps at the exact moment of intent; no email delivery risk in the paid path |
| **Change** | Weekly, not daily, tracking | Cuts model cost by 7 and matches how often a small business can act |
| **Cut** | Dashboards, filters, tags, teams, roles, exports | One page with one job. Fewer features done well |
| **Cut** | Credits and prompt quotas | Two prices, each a plain sentence |
| **Cut** | Ten engines. We run three names everyone knows | Each extra engine adds cost and noise, not understanding |
| **Cut** | Sales demos, onboarding calls, trials that need a card | The free audit is the trial |
| **Add** | A fix list in plain words, each item tied to a stored answer or source | "What do I do now" is the missing step in the tools I read, and it is what the $19 buys |
| **Add** | A public link and preview image for every report | The report is the outreach: send a founder their own result |
| **Add** | Anyone holding a report link can buy the unlock, not only the person who ran it | Makes the outreach plan for the first 100 users actually convert |
| **Add** | The method on every report: models, date, questions, runs, and that API answers can differ from the apps | Trust. Competitors bury this |

## Pricing and paywall

- **Free:** one audit, 5 questions, ChatGPT only, score, answers, competitors, sources.
- **Full report, $19 once:** 20 questions, ChatGPT, Claude and Gemini, the fix list, the
  three-model competitor table.
- **Tracker, $29 a month:** the full report re-run every week, a trend line, "check again now".
- **Paywall position:** directly under the free score, at the moment the user has just learned
  who is being recommended instead of them. The locked parts are visible, blurred and labelled,
  with real facts from the free run as the hook.
- **Why they pay:** the free result creates a specific worry ("ChatGPT names three competitors
  and not me"). $19 answers the two follow-up questions that worry raises: is it the same on
  Claude and Gemini, and what do I do about it.
- **Cost to us:** not measured yet. Web searches are expected to be most of it: $0.05 to $0.15 for a
  free report and $0.35 to $1.05 more for a full one, from list prices and the limits in the code.
  Tokens come on top. The working is in `docs/ARCHITECTURE.md`. (The first estimate, $0.06 and $0.80,
  was made when Gemini was still going to search.)
- **Open question for Abdullah:** the tracker at $29 a month sits level with Otterly Lite (€29,
  daily, 16 prompts). Ours is weekly with 20 questions on 3 models and a fix list. The spec's
  price stands unless you want to undercut (for example $12). Not blocking: it is one Stripe price.

## Pushback raised at planning, and the outcome

1. **Magic link before paying (spec).** Problem: Supabase's built-in email sends 2 an hour and
   only to project team addresses, and a sign-in step at the moment of payment is where a
   reviewer gets stuck. Alternative: pay first, account after. **Abdullah chose the alternative.**
2. **Eight features, two products, PDF, alerts, compare and admin in 72 hours (spec).** Problem:
   a wide build that half works scores worse on both judged criteria. Alternative: free loop and
   the $19 report first, the tracker second, the rest on a written cut line. **Abdullah chose the
   alternative.**

## Changes from `brief/ARCHITECTURE.md` and `brief/PRODUCT-SPEC.md`

| Guide said | Plan does | Why |
|---|---|---|
| Separate share token for a public view | One unguessable report URL; the server only sends paid sections to the buyer | One link to share and to pay from; simpler to reason about and to test |
| Access by owner or anonymous token | Access by purchase: buyer device, or a private link key, or (later) the signed-in buyer | Lets someone who was sent a report buy their own unlock |
| Magic-link sign-in when saving or paying | Accounts moved to the cut line; a private link reopens a paid report | See pushback 1; also avoids custom SMTP on the critical path |
| Audit waits for "business confirmed" | Audit runs straight away; one "Not right? Fix it" correction restarts it | Never a blank wait; most profiles will be right |
| `invoice.payment_failed` and three other events | Adds `checkout.session.async_payment_succeeded` and `invoice.paid`, checks `payment_status` | Stripe's current fulfilment and subscription guides |
| Structured output for mention analysis | Brand match and position are pure tested functions; only the competitor list uses a structured model call | Deterministic where it can be; cheaper; testable |
| "Sources cited" from one call | Answer call with web search (plain text), then a separate structured analysis call | Structured output with web search in one call is not confirmed for any provider |
| Paid audit in one invocation or batches | Resumable runner: work state in the database, stream closes at 240 s and the client reconnects | Vercel Hobby cuts streams at 300 s; 60 calls can pass that |
| Hosted limiter or Postgres counter | Postgres counter | No extra vendor or key; volume is tiny |
| Cron weekly | Cron daily that picks trackers 7 days old | Hobby cron runs at most daily and drifts up to 59 minutes |
| `middleware`, anon and service_role keys | `proxy.ts` (only if accounts ship), publishable and secret keys | Next.js 16 and current Supabase docs |

## Small decisions made at planning (reversible)

- **Free model is ChatGPT.** It is the name buyers use, so "ChatGPT did not mention you" is the
  strongest first line. Gemini would be cheaper to run free (5,000 free grounded requests a
  month). One config value to switch.
- **Low-cost model tier for all three** (`gpt-6-luna`, `claude-haiku-5-5`,
  `gemini-3.5-flash-lite`), with web search on. Stated on every report. Mid-tier is a config change.
- **Web search on, including the free audit.** Without it there are no sources and the answers
  are further from what the apps say. It is most of the cost (about 1 cent per answer).
- **Example chip replays a stored real report** marked "Sample" with its date. Instant, free and
  honest. Which site to use as the sample: Abdullah picks at step 10.
- **Cache Components off** in the Next.js scaffold: every screen is per-request data.
- **Hashes, not raw values,** for IPs and device tokens.
- **Working name stays "Mentioned"** until Abdullah says otherwise.

## Sources for the technical facts in `PLAN.md` (read 13 Dec 2026)

- Vercel: /docs/functions/configuring-functions/duration, /docs/functions/limitations,
  /docs/fluid-compute, /docs/functions/streaming-functions, /docs/cron-jobs,
  /docs/cron-jobs/usage-and-pricing, /docs/cron-jobs/manage-cron-jobs, /legal/terms
- Next.js: /docs/app/guides/upgrading/version-16, /docs/app/api-reference/file-conventions/proxy,
  /docs/app/api-reference/file-conventions/route, /docs/app/api-reference/cli/create-next-app,
  /docs/app/api-reference/functions/after, /docs/app/api-reference/functions/image-response
- Stripe: docs.stripe.com/checkout/fulfillment, /payments/checkout/build-subscriptions,
  /billing/subscriptions/webhooks, /webhooks, /webhooks/signature, /testing, /keys,
  /api/checkout/sessions/create
- Supabase: /docs/guides/auth/server-side/creating-a-client, /docs/guides/api/api-keys,
  /docs/guides/auth/auth-email-passwordless, /docs/guides/auth/auth-smtp
- PostHog: posthog.com/docs/libraries/next-js, /docs/advanced/proxy/nextjs
- shadcn/ui: ui.shadcn.com/docs/installation/next, /docs/tailwind-v4
- OpenAI: developers.openai.com/api/docs/pricing, /models, /guides/tools-web-search,
  /guides/structured-outputs
- Anthropic: platform.claude.com/docs/en/about-claude/pricing, /about-claude/models/overview,
  /agents-and-tools/tool-use/web-search-tool, /build-with-claude/structured-outputs
- Google: aistudio.google.com/docs/pricing, /docs/models, /docs/google-search,
  /docs/structured-output

These were read by research agents and summarised to me. Each one is re-read by `/8x-build`
before the step that uses it, as `CLAUDE.md` requires.

## Mismatches between the kit and the real brief (for Abdullah to decide)

1. The brief has no reference product; `/8x-plan` step 2 and `/8x-ship` scene 2 assume one.
   Handled here with the category teardown.
2. Fixed 13 Dec: `/8x-ship` said a 3 to 5 minute Loom; the brief says 5 to 10 minutes.
3. Fixed 13 Dec: `/8x-ship`'s note outline now lists the four sections the brief requires (idea,
   journey, monetisation, first 100 paying users).
4. `/8x-qa` expects a Playwright MCP server. This session has the app's built-in browser instead.
5. `/8x-build` expects the Stripe CLI. It is not installed on this machine.
6. Fixed 13 Dec: the guard hook now covers the Grep tool when its path or glob names an env or
   key file (7 new test cases). Known limit: a search across a whole folder is not blocked, so
   `.gitignore` must list `.env*` from the first commit (step 1) and searches stay scoped to
   source folders.
7. `brief/BRIEF.md` still has placeholder start and due times.

## Log

- `Sun 13 Dec 2026 14:00 PKT`: planning decisions above recorded. Nothing cut yet beyond the
  planned cut line.
- `Sun 13 Dec 2026`: **Abdullah removed the clock.** We stop planning around the 72-hour window
  and build in priority order while we can. 8x's own site says of assignments: "The timer is
  tracked and never enforced." The time budget in `PLAN.md` became a build order with three
  rules: always shippable, polish before breadth, submit-ready at each milestone. This overrides
  the "Scope to the clock" rule in `CLAUDE.md` for hours, not for order.
- `Sun 13 Dec 2026`: **Design ambition raised at Abdullah's request.** Every UI step now runs
  through the design skills (`impeccable`, `ui-ux-pro-max`, `frontend-design` and others; table
  in `PLAN.md`). 8x's site (8x.careers) is the craft bar. What we take: full commitment to one
  hue, type as the main visual, the product shown working inside the page, a choreographed
  entrance. What we do not take: their palette, typefaces, photography or fog effect, because
  that is their identity and their popup asks for a reference, not a blueprint. The motion
  limit in `brief/DESIGN.md` (150 to 250 ms) now applies to the report page only; the landing
  gets an entrance sequence and scroll moments, with reduced-motion respected.
- `Sun 13 Dec 2026`: **Visual direction chosen by Abdullah: "The marked-up transcript".** An AI
  answer is a document and we mark it up with pens: a highlighter stroke means "you were
  mentioned", a pen underline marks the competitors named, and black redaction bars cover locked
  sections. Why this over "The guidebook": the look is the product's own mechanism, it needs no
  legend, it works without colour, and redaction bars cannot leak paid data the way a blur over
  real content can. This replaces the "blurred" paywall in `brief/DESIGN.md` and the spec.
  Rejected: a dark "departures board" look, as too close to the usual AI dashboard.
- `Sun 13 Dec 2026`: **Primary audience for design: indie founder or small software owner.**
  Chosen by Claude when Abdullah said to pick what is best; reason and secondary audiences are
  in `PRODUCT.md`. Open to his correction.
- `Sun 13 Dec 2026, evening`: **Abdullah: git local for now, Vercel after the build is complete.**
  The spec said "live on Vercel from hour one". Concern I recorded: some things only the platform
  can prove (stream buffering, the 300 s function limit, cron, the client IP header, env set-up,
  the Open Graph image), and finding them late costs more. How it is contained: those limits
  were read from Vercel's docs before planning, platform-specific code is kept to a few files,
  every milestone is proven on the local production build, and going live is its own step
  (20a) with a checklist of exactly those items.
- `Sun 13 Dec 2026, evening`: **Stripe CLI will be installed** (Abdullah approved). With no
  deployed URL it is the only way a signed webhook reaches the app during the build.
- `Sun 13 Dec 2026, evening`: **Engineering standards written into `PLAN.md`** at Abdullah's
  request: one error type and route wrapper, a failure table for what the user sees, timeouts
  and bounded retries on every outside call, Zod at every boundary, validated env, database
  constraints, security headers, structured logs without personal data, strict TypeScript, CI.
- `Sun 13 Dec 2026`: **Impeccable's engine not downloaded.** It would fetch and run a program;
  Abdullah asked for the best and most token-efficient route, so its playbooks are followed by
  hand. Build path is code-first, his choice.
- `Sun 13 Dec 2026, evening`: **TypeScript 5.9, not 7.** `eslint-config-next` 16.5.1 declares
  support for versions below 6.1 only, and the Next.js starter itself installs 5.
- `Sun 13 Dec 2026, evening`: **Content Security Policy without nonces.** Next.js applies nonces
  only to pages rendered on each request, which would make the landing page slower. The cost is
  allowing inline scripts; the cover is that model and website text is never rendered as HTML.
- `Sun 13 Dec 2026, evening`: **Env checked per service on first use,** not all at start. A missing
  Stripe key should break checkout with a clear message, not the free audit or the build.
- `Sun 13 Dec 2026, evening`: **Four instruments, each with one meaning.** The approved direction
  had one hue plus a pen. Built: highlighter (you), red pen (named instead), grey pencil (could
  not check), ink bar (locked). The red pen is the one addition. An ink underline looked like a
  link, and the brief asks for three status colours. It is only ever a line or small text. Open to
  Abdullah's correction.
- `Sun 13 Dec 2026, evening`: **The landing page example uses invented businesses and says so.**
  There is no real report yet, and real companies should not appear in made-up answers. Step 10
  adds a real sample report.
- `Sun 13 Dec 2026, evening`: **shadcn/ui is installed when a screen first needs it,** not in step 2.
  The landing page needs a button, a text field and a table, which are native elements styled with
  our tokens. Installing it now would add packages nothing uses.
- `Sun 13 Dec 2026, evening`: **No theme switch.** Light and dark follow the device setting.
- `Sun 13 Dec 2026, evening`: **Next.js does not write `AGENTS.md`.** Abdullah chose to leave it out,
  so `agentRules` and `experimental.agentUpgrade` are off. Security updates are covered by `npm audit`.
- `Sun 13 Dec 2026, evening`: **The migration is tested on PGlite,** a real Postgres that runs inside
  the test process. It proves the access rules on every test run and in CI with no hosted project
  and no keys. What it cannot prove is how the hosted project is set up, so `check:database` repeats
  the key checks there.
- `Sun 13 Dec 2026, evening`: **The migration states every grant itself.** Supabase is moving from
  automatic to opt-in grants and projects differ, so relying on the default is unsafe either way.
- `Sun 13 Dec 2026, evening`: **The publishable key is refused, not shown zero rows.** With no grants
  it gets "permission denied", which is stricter than the plan's "reads zero rows".
- `Sun 13 Dec 2026, evening`: **An audit with a purchase cannot be deleted.** The plan said cascade
  everywhere; a payment record should outlive a careless delete.
- `Sun 13 Dec 2026, evening`: **The private link key is worked out from the purchase,** not stored on
  the report as planned. Two people can each buy the same report, so a key per report would either
  be shared or overwritten. A keyed hash of the purchase id needs no column and can be shown again.
- `Sun 13 Dec 2026, evening`: **"You are listed on 2 of them" was cut from the teaser facts.** We never
  open the pages ChatGPT used, so we cannot know. The fact is now how many of those pages are yours.
- `Sun 13 Dec 2026, evening`: **What counts as a mention.** A name in the path of someone else's link
  does not count. One capitalised word must keep its capital, so "a linear process" is not the
  product Linear. The cost: a brand an assistant writes in lower case is missed unless the brand
  writes itself that way. A business a model lists but the answer does not contain is dropped.
- `Sun 13 Dec 2026, evening`: **ChatGPT is sent the question and nothing else.** No system prompt and
  no mention of the business, because any hint would change what a buyer would be told. Web search
  is on, at most 3 tool calls, and OpenAI is asked not to store the exchange.
- `Sun 13 Dec 2026, evening`: **An answer that was cut off counts as "could not check".** A name missing
  from half an answer proves nothing.
- `Sun 13 Dec 2026, evening`: **The SDK's own retries are off.** We retry once ourselves, so the limit,
  the logging and the cost are the same for all three providers. "No credit left" also arrives as a
  429 and is not retried.
- `Sun 13 Dec 2026, evening`: **The private-address check runs inside the connection's own name
  lookup.** Checking first and fetching after leaves a gap in which the name can change its answer.
- `Sun 13 Dec 2026, evening`: **A very large page is cut at 1 MB, not refused.** The plan listed "too
  large" as a failure, but the top of a home page already says what a business does.
- `Sun 13 Dec 2026, evening`: **One new package, `htmlparser2`,** to turn a page into text. Doing it with
  patterns can be made to hang by a hostile page; a test covers that.
- `Sun 13 Dec 2026, evening`: **"Describe your business" asks for the name too,** because the name is
  the thing we look for in the answers.
- `Sun 13 Dec 2026, evening`: **A question may never name the business.** "Is Acme good?" would always
  mention Acme and make the score look better than it is. The code checks this; it does not trust
  the instruction alone.
- `Sun 13 Dec 2026, evening`: **Five questions or none.** If the model cannot write enough usable
  questions in two tries the report fails with a clear message. A score out of 3 must not look
  like a score out of 5.
- `Sun 13 Dec 2026, evening`: **One worker per report, holding a 30 second lease,** instead of taking
  answers one by one. Every write checks the lease in the same transaction. It covers two tabs, a
  crash and a restart with one rule, and needs less code.
- `Sun 13 Dec 2026, evening`: **The stream sends the whole report whenever it changes,** read from the
  database about every 0.7 s. Reconnecting needs no "where was I" logic, and a friend with the link
  watches the same thing live. The cost is a small read per viewer per 0.7 s while a report runs.
- `Sun 13 Dec 2026, evening`: **Work continues if the visitor closes the page,** so money already spent
  on answers is not wasted.
- `Sun 13 Dec 2026, evening`: **Every write is an SQL function called by name.** The tests and the demo
  run the same SQL as production, with only the connection swapped.
- `Sun 13 Dec 2026, evening`: **`npm run demo` runs the whole app with no accounts and no keys,** on an
  in-memory Postgres with invented answers. A reviewer can see every screen in a minute. It only
  works on the development server; the production build was searched and holds none of it.
- `Sun 13 Dec 2026, evening`: **The per-answer cache was cut.** Questions are written fresh for each
  report, so the same text almost never comes back. Reusing the whole report for a day covers it.
- `Sun 13 Dec 2026, evening`: **"Fix it" and "Describe your business" are one form.** Both ask for a name
  and a sentence. It replaces the planned profile editor.
- `Sun 13 Dec 2026, evening`: **The model lists names; plain text matching decides the verdict.** So
  "mentioned" can always be checked by reading the answer.
- `Sun 13 Dec 2026, evening`: **No `loading.tsx`.** With it, Next.js starts sending the page before it knows
  whether the report exists, so a wrong link answered 200. Without it, a wrong link is a real 404.
  The report is one quick read, and the page itself shows the wait while answers are made.
- `Sun 13 Dec 2026, evening`: **The ranked list is drawn with the same pen as the answers:** a yellow stroke for
  you, red strokes for the others, each as long as its count, with the count written beside it. A
  chart library would have added a second visual language for four to eight rows.
- `Sun 13 Dec 2026, evening`: **A long answer opens at the sentence that names you,** with the whole answer one
  click away. If you are not in it, it opens at the start.
- `Sun 13 Dec 2026, evening`: **The line under the score says who was named,** because that is the next thing an
  owner asks.
- `Sun 13 Dec 2026, evening`: **A business with no website can be checked too,** from a name and one sentence. It
  reuses the form that already existed for a site we cannot read.
- `Sun 13 Dec 2026, evening`: **Reports are not listed by search engines.** The link is the only way in, so a
  business owner decides who sees their result.
- `Sun 13 Dec 2026, evening`: **Analytics sends a short list of allowed fields and nothing else.** A report link is
  the only key to a report, so addresses, titles and referrers never leave the browser. This also
  replaces the planned `audit_id` on each event: the visit id is enough to follow the steps.
- `Sun 13 Dec 2026, evening`: **No analytics cookie.** The visit id lives in the tab and goes when it closes. The cost
  is that a visitor who comes back tomorrow counts as new.
- `Sun 13 Dec 2026, evening`: **The analytics library loads after the page works,** and not at all without a key.
- `Sun 13 Dec 2026, evening`: **Sharing is a quiet link, not a second big button,** because the button on a finished
  report should be the one that gets the full answer.
- `Sun 13 Dec 2026, evening`: **The sample report must be a real one.** The landing page already shows an invented
  example that says so. A link called "sample report" that led to invented results would not be
  honest, so it waits for the first real run.
- `Sun 13 Dec 2026, evening`: **The sample opens finished instead of replaying.** The landing page example already
  shows the marks being drawn, and a reader who asks for a sample wants the result.
- `Sun 13 Dec 2026, evening`: **A subscription event is only a nudge.** Stripe says events can arrive late, twice
  or out of order, so the webhook asks Stripe what the subscription is now and stores that.
- `Sun 13 Dec 2026, evening`: **The server refuses a live Stripe key.** This build must never take real money, so the
  setting only accepts a key that starts with `sk_test_` or `rk_test_`.
- `Sun 13 Dec 2026, evening`: **The test card is written next to the button.** The checkout is in test mode, and a
  reviewer should not have to look for a card number, or wonder if they will be charged.
- `Sun 13 Dec 2026, evening`: **No `/pricing` page.** A purchase is for one report, so the place to buy is the report.
  The landing page has the price table, and the header links to it.
- `Sun 13 Dec 2026, evening`: **The paywall sells one thing with one button.** The tracker is on the price table and
  gets its own button when it is built (step 15).
- `Sun 13 Dec 2026, evening`: **A buyer who came by a shared link gets their own device cookie before paying,** so
  what they buy opens for them and not for the person who shared it.
- `Sun 13 Dec 2026, evening`: **"I did not pay" appears after 30 seconds of waiting.** Someone who went back from the
  payment page by hand would otherwise be stuck looking at "confirming".
- `Sun 13 Dec 2026, night`: **Gemini answers without searching the web, and we say so before anyone pays.** Google only
  lets a searched answer be shown, unchanged, to the person who asked, and it may not be analysed.
  This product counts names in every answer and lets people share reports. The other choice was to
  drop Gemini. What it already knows is still worth reading next to the other two, as long as the
  paywall, the price table and the report itself say that it did not search.
- `Sun 13 Dec 2026, night`: **The payment itself creates the full run,** in the transaction that stores the purchase. A
  separate "start" step could fail after the money was taken.
- `Sun 13 Dec 2026, night`: **The database holds back what is not paid for.** A viewer who has not paid gets the free run
  from the query itself, so a mistake in a page cannot leak the rest.
- `Sun 13 Dec 2026, night`: **The five free ChatGPT answers are reused in the full report.** Asking them again would cost
  more and could change a number the buyer has already seen. The report says so.
- `Sun 13 Dec 2026, night`: **Nothing is sold that we could not deliver.** Without the Claude and Gemini keys the server
  refuses to start a checkout. Free reports still work.
- `Sun 13 Dec 2026, night`: **Three verdicts side by side, with each answer closed until asked for.** Sixty answers in
  full would bury the difference between the assistants, which is what was paid for.
- `Sun 13 Dec 2026, night`: **The private link turns into a cookie.** The key leaves the address at once, so a buyer who
  copies the address shares the free report. No account is needed, and the link stops working if
  the purchase does.
- `Sun 13 Dec 2026, night`: **Each assistant has its own line of four questions at a time.** A slow or broken one holds up
  only itself.
- `Sun 13 Dec 2026, night`: **Every fix points at stored evidence, and code checks it.** The model picks from a numbered
  list of questions and sites that left the business out. A fix with no real evidence, or with a
  number or website we did not give it, is dropped. Code counts the answers and sets the order.
- `Sun 13 Dec 2026, night`: **At most five fixes, and no promised results.** An owner can act on five. Nobody can honestly
  say what one page will do to an assistant's answer.
- `Sun 13 Dec 2026, night`: **The fix list comes first on the paid page,** then who was named, then the 20 questions. It is
  the part someone can act on today.
- `Sun 13 Dec 2026, night`: **A failed fix list does not fail the report.** The 60 answers are still worth reading. The page
  says the list is missing and one button writes it.
- `Sun 13 Dec 2026, night`: **The README says what has not been tried.** Until a real report has been
  made and paid for, "built" and "proven" are different things, and a reader should not have to find
  that out alone.
- `Sun 13 Dec 2026, night`: **Cost is given as a range with its working, not as one number.** The only
  honest single number is a measured one, and one query will give it.
- `Sun 13 Dec 2026, night`: **The tracker is sold in two places.** Quietly under the $19 button, for
  someone who already knows they want it, and with its own section after the fix list, where the
  reason to come back is clearest: did the fixes work. The $19 button stays the one that stands out.
- `Sun 13 Dec 2026, night`: **The same 20 questions every week.** New questions would be more
  interesting to read, but then a change in the count could come from us and not from the assistants.
- `Sun 13 Dec 2026, night`: **The line goes from 0 to 100%.** Zooming in would make small moves look
  dramatic. Answers change from day to day, and the page says so next to the line.
- `Sun 13 Dec 2026, night`: **A failed check never replaces a good one.** The earlier results stay and
  the page says which check did not finish. A subscriber should not lose last week's report because
  an assistant was down this morning.
- `Sun 13 Dec 2026, night`: **Billing opens only on the device that paid.** The private link is made to
  be passed around, and Stripe's page shows invoices and a card. The price of this: someone who
  clears their cookies cannot reach it from our page. Accounts (step 17) would solve that.
- `Sun 13 Dec 2026, night`: **A late payment blocks a second subscription.** Otherwise a worried buyer
  with a failed card could end up paying twice.
- `Sun 13 Dec 2026, night`: **Cut from the tracker:** email alerts (step 17), a line per assistant, and
  a list of which questions changed. The count and its line answer the question people pay for.
- `Sun 13 Dec 2026, night`: **Open question for Abdullah:** "Check again now" every day can cost more in
  searches ($12 to $36 a month) than the $29 it earns. Left as planned until the cost is measured.
- `Sun 13 Dec 2026, night`: **The costs page starts with what is left of each sale,** not with charts.
  The question it has to answer is whether a price is right. So it also has a line for the subscriber
  who checks again every day, because that is the one who could cost more than they pay.
- `Sun 13 Dec 2026, night`: **It calls nothing income.** Payments are in test mode, and the page says
  so. What is left is worked out from the averages, before Stripe's fee, hosting and tax.
- `Sun 13 Dec 2026, night`: **One word instead of an admin account.** There is one owner and one page
  that changes nothing. The word is a setting, the cookie holds only a signature and ends after 12
  hours, and changing the word signs everybody out. With no word set, the page does not exist.
- `Sun 13 Dec 2026, night`: **Cut from the costs page:** date filters, charts and a way to change
  anything. Thirty days and four tables answer the question.
- `Mon 14 Dec 2026, 03:20`: **No question may have a closed list of winners.** "Is Trello or Asana
  better?" is a real buyer question, but it counts against everybody else, so the score would be
  unfair by design. Comparison questions now ask about the category. "Alternatives to Trello" stays,
  because anybody can be the answer.
- `Mon 14 Dec 2026, 03:20`: **A plan is not a business.** "Calendly Free" counts as Calendly. Code does
  this for clear cases only, since "Final Cut Pro" is a name and not a plan.
- `Mon 14 Dec 2026, 03:20`: **Pages are "found", not "read" or "used".** OpenAI returns every page its
  searches came across, and an answer quotes only a few. The page says what we know. Next, if there
  is time: show the quoted pages apart from the rest.
- `Mon 14 Dec 2026, 03:20`: **Tables are read out row by row,** "Bolt. Best for: teams. Price: $5.",
  instead of drawn as tables. Real cells hold whole sentences, which do not fit a phone.
- `Mon 14 Dec 2026, 20:20`: **A busy assistant gets two more chances in the same run.** The buyer paid
  for three assistants, and a short overload is common. The pauses cost nothing while the others are
  still answering. The run can take about 40 seconds longer when an assistant is really down, which
  is better than a report with a third of it missing.
- `Mon 14 Dec 2026, 20:20`: **A business with an old and a new name is one business,** under the new
  name. Words in brackets after a name are left out of it.
- `Mon 14 Dec 2026, 23:32`: **The page says when a cancelled tracker ends, and what stays open.** Stripe
  keeps a cancelled subscription active until the paid month is over, so the page looked as if
  nothing had happened. Someone who has just cancelled wants to know that no more money is taken. It
  also says whether the full report closes then, which depends on having bought it separately.
- `Mon 14 Dec 2026, 23:32`: **Cancelling is taken back with "Keep the tracker",** on the same Stripe page.
  We ask for no reason and offer no discount.
- `Mon 14 Dec 2026, 23:32`: **After paying for the tracker the buyer lands at the trend,** with "Payment
  confirmed" there. The report above it looks the same as before, so the top of the page would look
  as if the payment had failed.
- `Tue 15 Dec 2026, 08:17`: **The report opens with a map of every answer.** 60 answers were one
  number and a very long page. The map shows in one look which assistant leaves you out and on which
  questions, and it fills in live, so the wait is the most interesting part and not the emptiest.
- `Tue 15 Dec 2026, 08:17`: **Questions are louder than verdicts, and can be filtered.** In a full
  report 60 verdicts had the same weight. Now "Nobody mentioned you" goes straight to the questions
  worth work.
- `Tue 15 Dec 2026, 08:17`: **A free report ends with the offer too.** The first offer stays right
  under the count. Someone who read all five answers had to scroll back up to buy, which is the
  wrong moment to add work. The view of the offer is still counted once per report.
- `Tue 15 Dec 2026, 08:17`: **The landing page shows what $19 buys,** on the same invented business
  as the first example, and it says that it is invented.
- `Tue 15 Dec 2026, 08:17`: **"Copy this list" on the fixes.** The person who reads the report is
  often not the one who edits the website. The list copies as plain text.
- `Tue 15 Dec 2026, 08:17`: **"Ask again what failed" is a link on a finished report,** and a button
  only when a report failed. One missing answer out of 60 is not the most important thing on the
  page.
- `Tue 15 Dec 2026, 08:17`: **Corrected: we said that all three assistants search the web.** ChatGPT
  and Claude do. Gemini answers from what it knows, and the landing page now says so.
- `Tue 15 Dec 2026, 08:17`: **Not built: a PDF button.** The browser's own print now gives a clean
  document, which covers the need.
- `Tue 15 Dec 2026, 10:23`: **The public example is a real paid report, about Buttondown.** The landing page used
  an invented business until now. A buyer should see what $19 really gives, with its real faults. It
  is open in full at `/example`, dated, and says that Buttondown is not a customer. This also settles
  the sample report planned in step 10b. It is one file, so another report can take its place.
- `Tue 15 Dec 2026, 10:23`: **A wide screen is filled with the product, not with decoration.** The sides were
  empty at 2560 px. Now a real answer is marked up beside the headline, the names that were
  recommended run across the whole window, and everything grows a little on large screens. Stock
  pictures or background shapes would say nothing about what we do.
- `Tue 15 Dec 2026, 10:23`: **White bars are gone from the plans and from the offer.** They stood for "locked" and
  read as a fault in the page. Plans now say "Not included". The offer shows the reader's own map
  with five answers in it and 55 empty boxes. It is also more honest: those questions are not hidden,
  they have not been asked.
- `Tue 15 Dec 2026, 10:23`: **A real header, footer, questions, contact, privacy and terms.** A stranger who is
  about to pay looks for these first. Each page says only what the product does today.
- `Tue 15 Dec 2026, 10:23`: **Contact messages are kept in our own database and read at `/admin`.** No email
  service is connected, and an address in the page would invite spam. Five messages a day from one
  network. The owner answers from their own mail. A report links to it and passes on which report
  it is.
- `Tue 15 Dec 2026, 10:23`: **"Your reports" without accounts.** The browser is already the key to what somebody
  bought, so the same cookies can list it. This covers most of what accounts were for (step 17). It
  does not follow a person to another device: the private link does that.
- `Tue 15 Dec 2026, 10:23`: **The middle plan leads to the example, not to the payment page.** Both paid plans
  start from a free report, because an offer is worth more next to your own result.
- `Tue 15 Dec 2026, 10:23`: **The refund promise is narrow on purpose:** within 14 days of paying, when
  a paid report did not finish or asks about the wrong kind of business. Those are our faults. An
  answer the buyer does not like is the product working. Refunds are made by hand in Stripe.
- `Tue 15 Dec 2026, 10:23`: **Buttondown can be named.** Checked again after Abdullah asked: the counts in
  the saved report match a fresh count of its 60 answers, it holds no email address or key, what the
  assistants say about Buttondown is neutral or kind, and the page says that it is not a customer
  and that the assistants can be wrong. No lawyer has read the privacy or terms page.
- `Tue 15 Dec 2026, 10:23`: **Not built:** testimonials, customer logos, a blog and a status page. We have none of
  what they would show, and inventing it would cost the trust this product sells.
- `Tue 15 Dec 2026, 11:14`: **Sales stop too, at twice the daily budget.** In test mode anybody can "buy"
  with Stripe's published card, and each report costs us about $0.71. Free checks stop at the budget
  itself, so they can never use up what a buyer needs. With real money a sale pays for itself, and
  this limit should go or become much higher.
- `Tue 15 Dec 2026, 11:14`: **"Check again now" keeps its one check a day.** Measured, a subscriber who uses it
  every day costs $25.25 of $29. No monthly limit for now.
- `Tue 15 Dec 2026, 11:14`: **Refunds still do not close a report.** They are rare, by hand, and for a report
  that did not work. Taking it away as well would gain nothing.
- `Tue 15 Dec 2026, 12:16`: **Stripe is the source of truth, and our copy repairs itself.** Abdullah's
  principle. Pages still read our copy, because asking Stripe on each visit is slow and ties our
  uptime to theirs. But only Stripe's own answer is ever written to it: after an event, when a buyer
  comes back, and once a day for everything that can still change. Stripe's fulfilment guide also
  recommends asking on the return page next to the webhook. The rule in `CLAUDE.md` now says so.
- `Tue 15 Dec 2026, 12:16`: **A full refund closes the report.** This replaces the decision of this morning. If
  Stripe decides what is paid, then money that went back is not paid. A partial refund closes nothing.
- `Wed 16 Dec 2026, 05:30`: **The fix list now says which lists to get on.** In the saved Buttondown report one
  "10 top newsletter tools" article came up in 14 of the 43 answers that left it out, more than any
  fix it got, and no fix said so. The model saw only site names. Page titles stay away from it on
  purpose, because anybody can write one. So plain matching on the address and title decides whether
  a page looks like a list, and the model is told yes or no. Reddit, YouTube, Wikipedia and other
  sites that anybody can write on do not count, since there is no editor to ask.
- `Wed 16 Dec 2026, 05:36`: **A list must be about what the buyer asked.** The first version told Buttondown to get
  on two Tom's Guide lists, and they were about blogging sites and website builders. Now the page has
  to share a telling word with the question, such as "newsletter".
- `Wed 16 Dec 2026, 05:36`: **A fix about lists counts only the answers that found those lists.** The model liked to
  point at every question as well, and the page then said "43 of 43 answers". It is 19.
- `Wed 16 Dec 2026, 05:30`: **Lists and other sites each get six lines of evidence.** Busy sites such as YouTube
  used to push the lists out. The site of a business that was named is marked as a rival's, so we
  never suggest asking it for a favour. Known limit: a rival that no answer named can still be
  suggested, if it has a list of its own.
- `Wed 16 Dec 2026, 05:30`: **The public example has a new fix list,** written by the same code from the same 60
  answers of 14 December. It was written again after each change to that code and never edited by
  hand. The answers and their counts did not change.
- `Wed 16 Dec 2026, 05:30`: **A buyer is asked to save the private link, once.** Without accounts it is the only
  other way in, and it was a small text link. It now shows while the answers are still coming, when
  there is time to read it, and turns back into the small link once it was copied. Not a pop-up:
  nobody should have to dismiss something to read what they bought.
- `Wed 16 Dec 2026, 05:30`: **The demo builds every page before it says it is ready.** The first click could take
  longer than the page waits, so the first thing a reviewer saw could be an error.
- `Wed 16 Dec 2026, 07:15`: **Seven Stripe events, and no more.** Checked against Stripe's docs after Abdullah asked. A
  payment that fails later grants nothing, so it needs no event. We have no trials and no pauses. A
  refund that fails is put right by the daily comparison. **Cut: disputes.** If a buyer asks their
  bank for the money back, the report stays open. With real money I would close it and add
  `charge.dispute.created` and `charge.dispute.closed`.
- `Wed 16 Dec 2026, 08:13`: **The test card is gone from the sales block,** on Abdullah's word: it made a finished
  product look like a trial. It now shows to somebody who comes back from Stripe without paying,
  because that is where a refused real card leads, and in the FAQ, the README and the note to 8x.
  The terms still say plainly that payments are in test mode.
- `Wed 16 Dec 2026, 08:13`: **Cut: promo codes and referral bonuses.** Abdullah raised them and thought them too much,
  and I agree. Nobody has paid yet, so a discount would hide whether $19 is right. A referral needs
  accounts and a balance, and we have neither on purpose. The shared report already does that work.
  A launch code later is one Stripe setting.
- `Wed 16 Dec 2026, 08:40`: **No login in this version, looked at again.** Abdullah asked for one if it could be built
  with precision today. It cannot: Supabase's own email only reaches members of the project's team,
  2 an hour, so a stranger needs an email service and a domain we do not have. A password without
  email could not be reset, and anybody could sign up with a buyer's address. It would also change
  who may open a paid report, hours after that was tested. So it is the next feature, as an option
  after the first result and never in front of it. An early price and a referral reward follow it.
- `Wed 16 Dec 2026, 08:40`: **The owner's page keeps its one password.** It is set by the owner outside the code, 10
  tries a day, signed out after 12 hours. A seeded account would do the same for one person, and its
  password would have to stay out of a public repository anyway.
