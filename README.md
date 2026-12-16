# Mentioned

People ask ChatGPT "what is the best booking app for a small yoga studio?" and buy what it names.
Mentioned shows a business owner whether they are named. Type a website, and it works out what the
business does, asks ChatGPT five questions a buyer would ask, and shows every answer with your name
in yellow and the names recommended instead in red. There is no account, and you watch the answers
arrive. $19 once adds Claude and Gemini, 15 more questions and a list of what to fix first.

![A finished report. The headline says ChatGPT mentioned you in 2 of 5 answers, and the first answer has three other businesses underlined in red.](qa/09-report-1440-light.jpg)

*Tidemark, its rivals and these answers are invented. The picture is from the local demo.*

## Where it stands

| | |
|---|---|
| Free report | Built |
| Paying $19 and the full report | Built, with Stripe in test mode |
| $29 a month tracker | Built, with Stripe in test mode. It sends no email yet |
| An example anyone can read | Built, at `/example`: a real paid report, in full |
| Contact, your reports, privacy, terms | Built. No lawyer has read the last two |
| Live address | https://getmentioned.vercel.app |
| Tried for real | Free reports, one bought with Stripe's test card (20 questions on ChatGPT, Claude and Gemini), and a tracker subscribed, checked again, cancelled and ended in test mode. Also a refund, buying again after it, a payment message that never came, and the daily comparison with Stripe. On the live address: a free report, a purchase and its refund, and a tracker bought and cancelled. Not yet: a renewal after a month. All of it is in [TESTING.md](TESTING.md) |

Stripe does not open accounts for businesses in Pakistan, where I live, so payments use Stripe's
test mode. No real money can be taken: the app refuses a live key.

## Try it with no accounts and no keys

You need [Node.js](https://nodejs.org) 22.

```bash
npm ci
npm run demo
```

It prepares every page first, which can take a minute, and says when it is ready. Then open
http://localhost:3182 and type any website, for example `tidemark.example`. The answers are invented, and the buy button pays straight away without Stripe. Everything else is the real code on
a real Postgres that lives in memory and is gone when you stop it.

Addresses that start like this show the harder cases:

| Type | To see |
|---|---|
| `broken.example` | A website that cannot be read |
| `silent.example` | ChatGPT does not answer |
| `partial.example` | One answer fails. If you then buy, the fix list fails too and can be asked for again |
| `long.example` | Very long names and answers |
| `tracked.example` | Buy the weekly one, and there are eight weeks to look at |
| `tracked.example`, bought weekly | Press "Change your card or cancel": it is cancelled for the end of the month. "Keep the tracker" takes that back |
| `late.example` | Buy the weekly one, then press "Change your card or cancel": the card fails. Press again to repair it |

On any other address that button ends the subscription.

http://localhost:3182/admin shows the contact messages, what the models cost and what is left of each sale. The word is
`demo-only-admin-word`. The amounts in the demo are invented.

You get three checks a day, as a visitor would. Restart the demo for three more.

## Run it for real

1. **Database.** In a new Supabase project, open the SQL Editor and run the files in
   [supabase/migrations](supabase/migrations) one at a time, in the order of their names.
2. **Settings.** Copy [.env.example](.env.example) to `.env.local` and fill in the values below.
   That file is ignored by Git.
3. **Start it** with `npm run dev`, or `npm run build` and then `npm start`, and open
   http://localhost:3000.

| Setting | Needed for | What it is |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SECRET_KEY` | Everything | The project's address and its secret key |
| `OPENAI_API_KEY` | Everything | ChatGPT's answers, and reading them |
| `HASH_SECRET` | Everything | A random text of 32 characters or more. Changing it later locks buyers out of their reports |
| `DAILY_BUDGET_USD` | Everything | Free checks stop for the day when model costs reach this number, new sales at twice that |
| `ANTHROPIC_API_KEY`, `GEMINI_API_KEY` | Paid reports | Without both, nothing can be bought |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Paid reports | Test mode keys only |
| `STRIPE_PRICE_REPORT`, `STRIPE_PRICE_TRACKER` | Paid reports | The ids of a $19 one-time price and a $29 monthly price |
| `NEXT_PUBLIC_SITE_URL` | Paid reports, link previews | The address people use, such as `http://localhost:3000` |
| `NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN`, `NEXT_PUBLIC_POSTHOG_HOST` | Counting visits | Optional |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | The check below | The app itself does not use it |
| `CRON_SECRET` | The tracker | A random text of 16 characters or more. The daily call has to know it |
| `ADMIN_TOKEN` | The costs page at `/admin` | Optional. A random text of 16 characters or more. Without it that page does not exist |

**To pay on your own computer,** let the [Stripe CLI](https://docs.stripe.com/stripe-cli) pass
Stripe's events on while the app runs. It prints the value for `STRIPE_WEBHOOK_SECRET`.

```bash
stripe listen --all-snapshot --forward-to localhost:3000/api/stripe/webhook
```

Then buy a report with card number `4242 4242 4242 4242`, any future date and any three digits.

**For the tracker,** save the [customer portal settings](https://dashboard.stripe.com/test/settings/billing/portal)
once in Stripe's test mode, with cancelling set to the end of the billing period. That is the page
where a subscriber changes their card or cancels. On Vercel, [vercel.json](vercel.json) makes the
daily call. On your own computer you can make it yourself:

```bash
curl -H "Authorization: Bearer YOUR_CRON_SECRET" localhost:3000/api/cron/weekly
```

**To check that the hosted database is closed to the public,** set the two Supabase keys and the
address in your shell and run `npm run check:database`. It prints table names and results only.

## Tests

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

The tests need no keys and no network. They run the real database functions on a local Postgres and
check webhooks with Stripe's own signature code. The parts they guard most closely are the ones that
would cost someone money or trust: what counts as a mention, who may see a paid report, and that one
payment is counted once.

## How it is built

TypeScript, Next.js, Postgres on Supabase, Stripe Checkout and PostHog. One app and one database,
with no queue and no second service.

- **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md):** a diagram, what happens in a report step by
  step, what happens when something fails, what a report costs to make, and the known limits.
- **[DECISIONS.md](DECISIONS.md):** the products I studied, what I kept, changed, cut and added, the
  pricing, and the reason for each choice.
- **[DESIGN.md](DESIGN.md):** why it looks like a page marked up with pens.
- **[PLAN.md](PLAN.md):** every step with its result, and what is still open.

## What I would do next

1. Let owners of five real businesses read their own fix list, and change what they cannot use.
2. Add email, and with it an optional login: a sign-in link that opens your reports on any device and
   lets a subscriber cancel from any of them. The first check stays without an account.
3. Email a subscriber when the weekly count changes. Today they have to come back and look.
4. Once some people have paid the full price: an early price for launch, then a reward for bringing
   another business. A reward needs the login.
5. Ask each question more than once. Assistants change their minds, and one answer is thin evidence.
6. Move the work from web requests to a queue, so a report finishes even if nobody is watching.
