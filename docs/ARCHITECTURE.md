# How Mentioned works

This describes what is in the code today. What is planned but not built is listed at the end. The
reasons behind each choice, and what was cut, are in [DECISIONS.md](../DECISIONS.md).

Mentioned is one Next.js app and one Postgres database. There is no queue, no cache and no second
service. The browser never talks to the database. It asks our server, and the server decides what
this visitor may see.

```mermaid
flowchart TB
  browser["Browser<br/>landing page and report page"]

  subgraph app["Next.js on Node"]
    create["POST /api/audits<br/>limits, then a new report"]
    stream["GET /api/audits/:id/stream<br/>sends the report as it changes"]
    runner["Audit runner<br/>one worker per report"]
    checkout["POST /api/stripe/checkout"]
    webhook["POST /api/stripe/webhook<br/>looks again at Stripe, then gives or takes access"]
    daily["GET /api/cron/weekly<br/>once a day, with a secret"]
  end

  db[("Supabase Postgres<br/>SQL functions, closed to the public")]
  site["The visitor's website"]
  openai["OpenAI<br/>ChatGPT, and our reader"]
  others["Anthropic and Google<br/>paid reports only"]
  stripe["Stripe Checkout<br/>test mode"]
  cron["Vercel's daily call"]

  browser -->|website address| create
  browser <-->|live updates| stream
  browser -->|buy| checkout
  create --> db
  stream -->|reads every 0.7 s| db
  stream -->|starts it if nobody else is| runner
  runner -->|reads the home page| site
  runner -->|asks, then reads the answer| openai
  runner -->|asks| others
  runner -->|saves each step| db
  checkout --> stripe
  stripe -->|signed event| webhook
  webhook -->|purchase and full run, together| db
  cron --> daily
  daily -->|starts what is due| db
  daily --> runner
```

PostHog is left out of the drawing. It receives a short list of counts from the browser and the
webhook, and the product works without it.

## A free report, step by step

1. **The visitor types an address.** `POST /api/audits` checks that it is a public website. If the
   site was already checked today (UTC), the same report opens and nothing is spent. Otherwise
   the daily budget and the limit of 3 checks per network per day apply, and a report is created.
2. **The report page opens a stream.** The stream reads the report from the database every 0.7
   seconds and sends all of it when something has changed. It also starts the audit runner when
   nobody else is working on this report.
3. **The runner reads the home page** and one model call turns it into "what you are" and "who
   you are for". If the site cannot be read, the visitor can describe the business instead.
4. **It writes 5 questions** a buyer would ask. A question that names the business is thrown away.
5. **It asks ChatGPT each question,** with web search on. Only the question is sent, because any
   hint from us would change the answer.
6. **It reads each answer.** A model lists the businesses named. Whether the visitor's business is
   among them is decided by plain text matching in [mention.ts](../src/lib/mention.ts), and the
   same code places the yellow marks. So what is counted is exactly what is marked.
7. **It saves the score,** and the stream ends.

## A paid report

1. The buy button sends a report id and a product name. The price comes from our settings, never
   from the browser.
2. The buyer pays on Stripe's page and comes back to the same report. Coming back grants nothing.
3. Stripe sends a signed event. The webhook checks the signature over the exact bytes received and
   asks Stripe what this checkout is now, because an event can be late. Then one database transaction stores the event id, stores the purchase and creates the full run.
   The same event sent twice changes nothing.
4. The page, which has been asking "have I paid yet", opens the paid stream. The runner writes 15
   more questions and asks ChatGPT, Claude and Gemini. The five free ChatGPT answers are kept.
5. Last, it writes [what to fix first](../src/server/fix-list.ts). A model words the advice and
   points at stored questions and sites by number. Code drops any advice without real evidence,
   counts the answers behind the rest and sets the order.
   [Plain matching](../src/lib/list-pages.ts) on the address and title of a page says whether it
   looks like a list of what the buyer asked for. The model is told only that it does.

Gemini answers without web search. Google's terms do not allow a searched answer to be analysed or
shown to anyone but the person who asked. The report, the price table and the paywall all say so.

## Stripe is right when we differ

A report page reads our own copy of what was paid. Asking Stripe on every visit would be slow, and
buyers would be locked out whenever Stripe is down. So the copy has to stay true. Nothing is written
to it except what Stripe answered a moment before, whoever made us ask:

| Who makes us ask | When | Covers |
|---|---|---|
| A signed event | Within seconds of every payment, renewal, failure, cancellation or refund | The normal case |
| The buyer, back from the payment page | After 4 and after 30 seconds without the event. The page names the checkout and nothing else: Stripe says whether, what and by which device it was paid | The event is late or lost |
| The [daily comparison](../src/server/payment-sync.ts) | In the daily call, before any check is started | Everything bought in the last 30 days and every running tracker, however old |

All three use the same function to read and the same one to store, and each can run twice without
changing anything. When Stripe does not answer, nothing is changed. A correction by the daily
comparison is logged as `payment_corrected`. More than one now and then means events do not arrive.

A report closes when all of its money was given back. After a part of it, it stays open. Giving back
a month of a tracker does not end the subscription: cancel it in Stripe as well.

## The tracker

1. It is the same checkout as a subscription, from the paywall or after the list of fixes. The
   transaction that stores the purchase also plans the first weekly check, seven days after the
   full report.
2. Once a day Vercel calls `/api/cron/weekly`. One SQL function picks the trackers whose week is
   over, adds a `weekly` run to each and sets the next date, all in one transaction. So a call that
   arrives twice starts nothing twice, and a missed day is caught up the day after.
3. A check asks the same 20 questions on all three assistants. With other questions the line would
   mean nothing. "Check again now" does the same once a day, as a `manual` run.
4. The page shows the share of answers for the last twelve checks. It compares shares and not
   counts, because an assistant that is down leaves fewer answers to count.
5. Stripe decides whether the subscription is still good. The webhook asks Stripe for its state
   on every event. When it ends, the trend and the weekly checks stop, and so does the full report
   unless it was also bought on its own.

The daily call also finishes paid reports that stopped half way because nobody had the page open.

## Who may see what

| Viewer | Sees |
|---|---|
| Anyone with the report link | The 5 free questions, the answers, the score, who was named, the sources |
| The browser that made the report | The same, and may correct the business description once |
| The browser that paid, or one that opened the buyer's private link | Everything that was bought. For a tracker, also the trend and "Check again now" |
| The browser that paid, and only that one | The billing page at Stripe. A private link is made to be passed on, and a billing page is not |
| The owner, with the word in `ADMIN_TOKEN` | What everything cost and the contact messages, at `/admin`. Signed in for 12 hours, 10 tries per network per day. Without the setting the page does not exist |

`/reports` lists what the same browser made or bought, from the same cookies. `/example` is one real
report saved in `src/content`, so it needs no database and is the same for everybody.

There are no accounts. A browser is recognised by a random cookie that scripts cannot read, and the
database holds only a keyed hash of it. The private link carries the purchase id and our signature,
so it cannot be guessed, and it stops working if the purchase does.

The split is made in the database query. A visitor who has not paid is never sent the paid part, so
there is nothing hidden in the page. The empty boxes in the offer stand for questions that have not
been asked.

## What is stored

Ten tables, defined in [supabase/migrations](../supabase/migrations).

| Table | Holds |
|---|---|
| `audits` | One report: the site, the business profile, the status, who is working on it |
| `questions` | The buyer questions, free and paid |
| `runs` | One pass over the questions: `free`, `full`, `weekly` or `manual` ("Check again now") |
| `answers` | One answer from one assistant: text, verdict, names, sources, time, tokens, cost |
| `scores` | The counts for one run |
| `fix_lists` | What to fix first, for one paid run |
| `purchases` | What was bought, by which browser, and whether it is still valid |
| `stripe_events` | Event ids already handled |
| `rate_limits` | Uses per key per day |
| `messages` | What somebody wrote on the contact page, with their email address |

Every table has Row Level Security on. The public database role can read and write nothing. Two
policies let a signed-in owner read their own reports and purchases, ready for accounts if they come.

Everything the server does to the data is an SQL function that runs as one transaction. The tests
and the local demo run the same SQL on a real Postgres inside the Node process.

## When things go wrong

| What happens | What we do |
|---|---|
| A model call is slow or fails | 45 seconds at most, and one more try when that can help. Then the answer is saved as "could not check" and left out of the score |
| One assistant is down | After 3 failures it is left alone. If it said it was busy, what it missed is asked again after 10 and after 30 seconds. The others carry on, each in its own line of 4 at a time |
| The server stops in the middle | Every finished step is saved. The worker's claim on the report ends after 30 seconds, and the next stream carries on from there |
| Two tabs, or a friend, open the same report | They watch the same run. One worker holds the claim, and every save checks it, so nothing is asked twice by two workers |
| A run takes longer than one request may | The runner stops taking new questions 240 seconds after the request began and the stream closes at 280. The browser reconnects and the work goes on |
| The fix list cannot be written | The report finishes without it, and one button tries again |
| Some paid answers failed | "Ask again what failed" asks only those, up to 5 times a day |
| A weekly check fails | It is set aside. The results from before stay on the page with a line that says so, and the next daily call tries again |
| A subscriber's card fails | The weekly checks stop, the page says why, and one button opens Stripe's page to change the card. They cannot buy a second subscription by mistake |
| A connection stalls | Reading a website or a report gives up early and asks once more. An answer is saved again after 1 and after 4 seconds, because it took money to get. A save that would count twice is not repeated: then the run counts as failed, as in the rows above |
| Our database is down when Stripe calls | The webhook answers with an error, so Stripe sends the event again |

## What keeps it safe

- **Reading strangers' websites.** Only public addresses. The check runs inside the connection's own
  name lookup, so the address that was checked is the one that is used, and it runs again on each of
  at most 3 redirects. A connection that stalls is tried
  once more. 12 seconds and 1 MB at most. See [fetch-page.ts](../src/server/fetch-page.ts).
- **Text we did not write.** Website text and model answers are passed to our reader as marked data
  with an instruction to ignore requests inside it. They are shown as text, never as HTML. The
  reader has no tools, so text that does fool it can change wording and nothing else. The titles of
  pages that the assistants found never reach it: our own code reads those.
- **Input.** Every request body, model reply and database result is checked against a schema.
  Requests that change something must come from our own pages. Stripe proves itself by signature.
- **Keys.** Files that hold keys are marked server only, so a build fails if one reaches the
  browser. Only Stripe test keys are accepted, so a live key put there by mistake is refused.
- **Limits.** 3 free checks, 20 payment pages, 5 messages and 10 tries at the owner's word, each per
  network per day. Free checks stop when the day's models have cost `DAILY_BUDGET_USD`, and new
  sales and "Check again now" stop at twice that. Paying with a test card costs the buyer nothing
  and us a real report, so a sale needs a limit as well.
- **Privacy.** Network addresses are stored only as keyed hashes. Analytics sends event names and a
  few counts, never an address, because a report link is the key to a report. Logs have a fixed
  list of fields.

## What a report costs to make

Measured with real models, read from the costs page on 15 December 2026. These are very few runs,
so take them as a first reading: two free reports, one full one and one tracker check.

| | Cost | Left of the price |
|---|---|---|
| Free report | $0.08 | It pays off if 1 in about 228 free checks leads to a $19 sale |
| Full report, with its free part | $0.71 | $18.29 of $19 |
| Tracker, one check a week | $3.15 a month | $25.85 of $29 |
| Tracker, and "Check again now" every day | $25.25 a month | $3.75 of $29 |

Stripe's fee, hosting and tax are not in these numbers.

Why the cost is what it is can be seen from list prices (read on 13 December 2026, kept in
[models.ts](../src/server/providers/models.ts)) and from the limits in the code is the price of the
web searches, $0.01 each. These are the limits, not what was measured. An answer may use up to 3.

| | Answers with search | Searches at 1 each | Searches at 3 each |
|---|---|---|---|
| Free report | 5 | $0.05 | $0.15 |
| Full report, on top of the free one | 35 (15 ChatGPT, 20 Claude) | $0.35 | $1.05 |
| One tracker check | 40 (20 ChatGPT, 20 Claude) | $0.40 | $1.20 |

Tokens come on top: the answers themselves, the 20 Gemini answers, one short reading call per
answer, and the calls that write the profile, the questions and the fix list. Those models cost
between $0.10 and $2.50 per million tokens, so searches should be most of the bill. A call
that fails and is tried again can cost twice.

The page at `/admin` adds up the real numbers for the last 30 days: what is left of each sale, what
each kind of check and each assistant costs, and the whole cost of the latest reports. Its first
table also answers whether a subscriber who checks again every day is sold at a loss.

Two things hold the total down: a site is checked once a day however many people ask, and free
checks stop when the day's spend reaches `DAILY_BUDGET_USD`, where a report under way already counts
with what it is expected to cost.

## Known limits

- **The daily budget is a brake, not a wall.** It is checked when a report, a payment page or
  a check starts, with a reserve for what is under way. Payment pages that are open already (an
  hour at most) can still be paid after it is reached, and weekly checks always run.
- **The work lives in web requests.** If everybody closes the page and the server is stopped, a
  report waits until someone opens it again. A paid one is also picked up by the daily call.
- **The tracker can cost more than it earns.** By the first measurements someone who
  presses "Check again now" every single day costs $25.25 of their $29, before Stripe's fee. That is
  still no loss. A business that needs more searches per answer could turn it into one, and then the
  button needs a monthly limit.
- **Two reports per daily call,** because both have to fit in one request of 300 seconds. That is
  room for about 14 trackers. The next ones run a day or more late, never not at all.
- **Refunds are made by hand** in Stripe, by the owner, after a message. A report refunded more than
  30 days after it was bought closes by its event only, without the daily comparison behind it.
- **Two payment events at the same moment** could be saved in the wrong order. Each asks Stripe what
  the subscription is now, so the next event or the daily comparison puts it right.
- **A model call that we gave up on counts as $0** here, and the provider may still charge for it.
- **No email.** A subscriber has to come back to the page to see a new check.
- **Watching costs a small read every 0.7 seconds** for each open page while a report runs.
- **One run per question.** Assistants do not give the same answer twice. The report says how many
  answers it counted and that the apps can differ from what we are sent.

**What would change first with more visitors:** a queue, so reports run without anybody watching.
The runner already takes a report id, claims the work and carries on from saved steps, so a queue
would call the same function. The stream would stop starting work and only read.

## Not built yet

- **Accounts and email.** Buyers use the private link instead, and contact messages wait at `/admin`
  until the owner looks.
- **The live daily call and a subscription there.** The live address has been tried with a free
  report, a test purchase and a refund. The daily call to it has only been seen refusing a
  stranger, and a tracker has only been bought on my own computer.
