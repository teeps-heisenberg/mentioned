---
name: 8x-review
description: Step 4 of the 8x take-home. Reviews the whole repo before submission the way a senior reviewer at 8x would: secrets and supply chain, auth and RLS, payment and webhook safety, correctness against the brief, code quality and Git history. Every finding is verified against the code with file:line evidence before it is reported; nothing is fixed without the user's go-ahead. Use before shipping, when the user asks for a review or audit, or invokes /8x-review.
---

# /8x-review: senior review before submitting

Adapted from the mePro `/mepro-review` skill: static first, supply-chain aware, findings verified
against the code, severity-ranked.

## Hard rules

- Read-only until the user approves fixes. Then fix through `/8x-build` discipline.
- Never read or print `.env*`. If you find a secret in the repo or its history, report the file and
  the first characters only, and tell the user to rotate that key.
- Report only findings you have verified in the code. A suspicion you could not confirm goes under
  "Checked, not a problem" or "Could not verify", never as a finding.

## 1. Scan

```bash
git log --oneline --stat | head -100
git ls-files | grep -Ei '(^|/)\.env($|\.)|\.(pem|key)$' | grep -viE '\.env\.(example|sample|template)$' || echo "no secret files tracked"
git log -p --all | grep -Eo 'sk_live_[A-Za-z0-9]{4}|sk_test_[A-Za-z0-9]{20,}|whsec_[A-Za-z0-9]{6}|eyJhbGciOi[A-Za-z0-9_-]{30,}' | sort -u | sed -E 's/(.{10}).*/\1.../' || true
npm audit --omit=dev || true
```

## 2. What to check

**Secrets and supply chain**
- No secret in tracked files or history; `.gitignore` covers `.env*` and `.vercel`.
- Every dependency is needed, correctly named, and in the lockfile. Config files
  (`next.config.*`, `postcss.config.*`, `package.json` scripts) contain nothing beyond config.
- Server-only modules are not imported by client components (grep for the Stripe and service-role
  clients in `"use client"` files).

**Auth and data**
- Every table has RLS enabled with explicit policies; every query that reads user data is scoped
  to the signed-in user; server routes check the session before acting.
- Inputs validated on the server (zod or equivalent); no raw SQL built from strings.

**Payments**
- Checkout session created on the server with the price id from config, not from the client.
- Webhook verifies the signature against the raw body, handles only the events it needs, is
  idempotent (event id stored), and is the only thing that grants paid access.
- Paid features are checked on the server, not only hidden in the UI.

**Correctness against the brief**
- Walk the brief checklist in `PLAN.md` line by line: built, cut (and logged in `DECISIONS.md`), or
  missing. Missing is the top finding.

**Quality**
- Typecheck, tests and `npm run build` pass (run them; report real output).
- Error, empty and loading states exist on the main screens; no console errors on load.
- Commits are small and readable; no "wip"/"fix" noise left that a short honest message would explain.
- README explains: what it is, how to run it locally, the env var names, the architecture, and the
  decisions summary.

## 3. Write the review

`REVIEW.md`, severity-ranked: **Blocker** (must fix before submitting), **Should fix**, **Nit**.
Each finding: `file:line`, what is wrong, the evidence, the concrete fix. Then
"Checked, not a problem" and "Could not verify" lists.

## 4. Hand back

The blockers first, in one line each, and a proposed fix order with time estimates against the
remaining window. Wait for the user's go-ahead before changing code.
