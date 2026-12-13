# TESTING: <product name>

- **Build:** commit `<sha>` · **Live URL:** <url> · **Walked:** <date time PKT>
- **Automated suites:** `<command>`: <real result>

## Test accounts made (delete after review)

| Role | Email | Created on |
|---|---|---|
| free user A | qa+a-1@example.com | local / live |
| free user B | qa+b-1@example.com | local / live |

## Journeys

| # | Path (as who, on what width) | Expected | Local | Live | Note / screenshot |
|---|---|---|---|---|---|
| 1 | New visitor, 1440: open `/`, click main CTA | sign-up screen | | | |
| 2 | ... core action ... | | | | |

## Money path

| # | Path | Expected | Local | Live | Note |
|---|---|---|---|---|---|
| M1 | Free user hits the paywall | paywall copy + price shown | | | |
| M2 | Pay with 4242 4242 4242 4242 | Checkout succeeds, webhook grants access | | | |
| M3 | Refresh after paying | still paid | | | |
| M4 | Cancel at Checkout | still free, clear message | | | |
| M5 | Open `/success` without paying | no access granted | | | |
| M6 | Declined card 4000 0000 0000 0002 | clear error, still free | | | |

## Access (two users)

| # | Path | Expected | Result |
|---|---|---|---|
| A1 | User B opens user A's item URL | not found / forbidden | |
| A2 | User B calls the API for user A's row | rejected by RLS | |

## Analytics

| Event | Fires once per action | Seen in PostHog |
|---|---|---|

## Open failures

- <none / list>
