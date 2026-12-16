# Review before going live

15 December 2026, on commit `ce62c61`. Two ways, on purpose:

1. **As a stranger:** more than 50 requests against the production build and the demo, trying to get in, to
   get paid things for free, or to spend our money.
2. **In the code:** every route, the database functions, payments and the report worker. A second
   reviewer (a separate agent that was not told what the first one thought) read it all on its own.

A finding is listed only after it was reproduced or confirmed in the code. Everything under
"Blocker" and "Should fix" is fixed, with a test that covers it.

## Blocker

**1. One request could freeze the server.** Fixed.
`src/server/visitor.ts`, reached from `src/app/r/[publicId]/page.tsx`. The report page put the
address from the link into a search pattern without checking it first. With the address
`/r/(a*)*b` and a long cookie name, each two letters more tripled the time: 327 ms for 24 letters,
988 ms for 26, and no end at 60. `/r/(` gave an error page instead of "not found".
*Now:* an address that cannot be a report is not found before anything else happens, and cookie
names are compared as plain text. The same request with 60 letters takes 24 ms.

## Should fix

**2. Paid work had no spending limit, and test payments are free.** Fixed.
`src/app/api/stripe/checkout/route.ts`, `src/app/api/audits/[publicId]/check/route.ts`. Anybody can
pay with Stripe's published test card, and each paid report costs about $0.71 in model calls.
*Now:* no new sale or "Check again now" once the day has cost twice the daily budget, 20 payment
pages a day for one network, and a payment page closes after an hour.

**3. The daily budget did not see reports that had only just started.** Fixed, needs a migration.
`budget_left` in `supabase/migrations/20261214120000_costs.sql`. The cost is known when the answers
are in, so 100 reports started in one minute from different networks all got through.
*Now:* a run that is being worked on counts with 15 cents (free) or 75 cents (paid), and requests at
the same moment wait for each other. In `20261215190000_budget_reserve.sql`.

**4. One failed save threw away a whole paid check.** Fixed.
`src/server/audit-runner.ts`. One lost call to the database marked a weekly check as failed, with 54
good answers in it, and all 60 were bought again the next day.
*Now:* an answer is saved again after 1 and after 4 seconds.

**5. Work could go on past the end of a request.** Fixed.
`src/server/report-stream.ts`. After the 240 second stop the same request offered the work again, with
a new 240 seconds. The platform ends a request at 300, so questions under way were lost and paid twice.
*Now:* the worker gets only the time that is left of the request.

**6. The owner's word could be guessed without a limit.** Fixed.
`src/server/admin.ts`. The form allows 10 tries a day, but the cookie was signed with the word alone, so
each guess could be tried as a home-made cookie instead. A long random word was safe, a phrase was not.
*Now:* our own secret is part of the signature. This signs the owner out once.

## Nit

**7. A worker could take over a report that had just been started again,** and work on the old run.
Fixed in `src/server/audit-runner.ts`.

**8. The visitor's network came from a header whose protection Vercel does not document.** Fixed in
`src/server/visitor.ts`: it now uses `x-forwarded-for`, which Vercel's docs promise to overwrite.

**9. The end date of a subscription is not stored if it was cancelled before its purchase arrived.**
**10. Two payment events at the same moment could be saved in the wrong order.** Both are now put right
within a day by the comparison with Stripe in `src/server/payment-sync.ts`, see below.

## Added after the review

Abdullah asked whether Stripe is the source of truth for payments. It was for prices, cards and the
state of a subscription, but nothing repaired our copy when an event was lost, and a refund did not
close a report. Now the page asks Stripe itself when the event is late, the daily call compares both
sides, and `charge.refunded` is handled. See "Stripe is right when we differ" in
`docs/ARCHITECTURE.md`.

Tried in Stripe's test mode with the real database: a lost event after payment, a partial refund, a
full refund, buying again, and a refund whose event was lost. The daily call found that last one,
closed the report and left the running tracker alone. A second call changed nothing.

## Tried, and it held

| Attack | Result |
|---|---|
| Use the checker to reach private addresses (localhost, `127.1`, `0x7f.1`, IPv6, cloud metadata, other ports, `file:`) | 15 of 15 refused |
| Send requests from another site, with no origin, `null`, or a look-alike | Refused |
| Open the paid part of somebody else's report, with no cookie or a forged key | Only the 5 free questions, also in the stream |
| Come back with `?checkout=success` without paying | Nothing opens |
| Send our webhook a payment without a signature, or with a wrong one | Refused |
| Choose another price or product | Refused, or ignored |
| Open billing, check again, restart or describe a report as a stranger | Refused |
| Put scripts into the business name and description | Shown as text |
| Guess the owner's word, write many messages | Stops at 10 and at 5 a day |
| Send visitors to another site through a private link | Always the report itself |
| Read source maps or the Git folder | Not found |

## Checked, not a problem

- **Keys:** no key of OpenAI, Anthropic, Google or Supabase in any commit. No file with keys was ever
  committed. No server code in browser files.
- **Packages:** `npm audit --omit=dev` finds 0 vulnerabilities.
- **Database:** Row Level Security on all ten tables, and only the server may call our functions.
- **Payments:** signature checked over the exact bytes, event and effect saved together, so an event that
  comes twice changes nothing.
- **Links in answers:** only web addresses become links.
- **Inline scripts are allowed** by the content policy. Next.js needs that for pages that are built once. No
  text from a website or a model is ever put in as HTML.

## Could not verify

- **Live Stripe keys in old commits:** the project's own guard blocks any command that contains that
  pattern. Each commit did pass `scripts/guard-secrets.sh`.
- **The live site** (tried on 16 December): the security headers are there, a stranger calling the
  daily address is refused, and so are a forged Stripe event and a request from another site. Still
  not tried there: the daily call itself, and a made-up network address.
- **What a model call costs that we gave up on.** We count $0, and the provider may charge for it.
