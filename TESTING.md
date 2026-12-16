# Testing: Mentioned

- **Live address:** https://getmentioned.vercel.app
- **Walked:** Wed 16 Dec 2026, 07:00 to 08:19 Pakistan time, at commits `4929483` to `376ad3e`; the billing page again at 08:26
- **Automated:** `npm test`: 566 tests in 50 files pass. Typecheck and lint pass. The build runs on GitHub with every push.

PASS means seen in a browser, or with a real request, in this session. "Demo" is `npm run demo`: the
same code with invented answers and no keys, so the unhappy paths can be walked for free.

## Free check

| # | Path | Expected | Demo | Live |
|---|---|---|---|---|
| 1 | Press the button with nothing typed | "Type your website address first." | PASS | NOT RUN |
| 2 | Type `http://169.254.169.254` | Refused, nothing is read | PASS | NOT RUN |
| 3 | Check a website | Progress within a second or two, answers one by one, then a count | PASS, 11 s | PASS, 30 s with real answers |
| 4 | Check a website already checked today | The same report opens at once | NOT RUN | PASS |
| 5 | A website that cannot be read | It asks for a name and one sentence, then works | PASS | NOT RUN |
| 6 | One answer fails | "Could not check", left out of the count, "Ask again" completes it | PASS, 59 then 60 | NOT RUN |
| 7 | A fourth check in one day | A plain message with the time it opens again | PASS | NOT RUN |
| 8 | Phone menu and footer | Every page is reachable | PASS | NOT RUN |

## Money path (Stripe test mode)

| # | Path | Expected | Demo | Live |
|---|---|---|---|---|
| M1 | Reach the end of the free count | Price, what is added, one button | PASS | PASS |
| M2 | Pay $19 with card 4242 4242 4242 4242 | The report opens by itself and 60 answers arrive | PASS, no Stripe page | PASS, 18 of 60 in about a minute |
| M3 | Reload after paying | Still open | PASS | PASS |
| M4 | Card 4000 0000 0000 0002 | "Your card was declined", nothing opens | NOT RUN, no Stripe page | PASS |
| M5 | Go back from Stripe without paying | "No payment was taken", with help for a refused card | PASS | PASS |
| M6 | Open the return address with a made-up payment | Nothing opens | NOT RUN | PASS |
| M7 | Refund in Stripe | The full report closes | NOT RUN | PASS, within seconds |
| M8 | Buy the $29 tracker | It starts and uses the answers already there | PASS | PASS |
| M9 | Cancel on Stripe's page | The end date shows, with "Keep the tracker" | PASS | PASS |
| M10 | Take the cancellation back on Stripe's page | The tracker goes on | PASS | PASS |
| M11 | A tracker ends | The full report closes | NOT RUN | PASS, within seconds |
| M12 | A renewal after a month | The tracker goes on | NOT RUN | NOT RUN, needs a month or a Stripe test clock |

## Somebody else

| # | Path | Expected | Result |
|---|---|---|---|
| A1 | Open a paid report without the buyer's cookie | Only the free part | PASS, live |
| A2 | Open it with a made-up private link | Only the free part | PASS, live |
| A3 | Ask for another person's billing page | 403 | PASS, live |
| A4 | Send a forged Stripe event | 400 | PASS, live |
| A5 | Start a check from another website | 403 | PASS, live |
| A6 | Call the daily job without its secret | 401 | PASS, live |
| A7 | Put the site in a frame | The browser refuses | PASS, live |
| A8 | Dodge the daily limit with a made-up network address | Still counted | NOT RUN, live |

## Width

Home, example, contact, terms, reports and a paid report at 375 px, and home and example at 1440 px,
all on the live address: no sideways scrolling. Earlier steps were looked at from 375 to 2560 px in
light and dark.

## Counting visits

PostHog answered 200 to our events from the live address. Not looked at inside PostHog itself.

## Found and fixed

1. The build stopped at `/reports` when no settings were there (`4929483`).
2. The test card stood next to the price (`376ad3e`).
3. A subscriber could switch from the tracker to a leftover $10 example plan on Stripe's billing page
   and keep the tracker. Plan switching is now off in Stripe. Looked at again on an active plan: only
   "Cancel plan" is offered.
4. The tracker's text on Stripe's page was an internal note. Changed in Stripe.

## Test data made

Buyer `stranger@example.com` in Stripe's sandbox: one report, refunded, and one tracker, ended.
