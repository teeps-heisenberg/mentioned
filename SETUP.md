# Setting up the 8x kit in D:\8x

1. Copy everything in this folder into `D:\8x` (so `D:\8x\CLAUDE.md`, `D:\8x\.claude\...` and
   `D:\8x\scripts\...` exist). The `.claude` folder is hidden in Explorer; copy it too.
2. Create `D:\8x\brief\` and, after pressing Start on 8x, paste the full brief into
   `D:\8x\brief\BRIEF.md`. Save any files 8x provides into `D:\8x\brief\`.
3. Check the guard works (needs Node):
   ```powershell
   cd D:\8x
   node .claude\hooks\guard.test.js
   ```
   It should end with `all passing`.
4. Start Claude Code in `D:\8x` and run `/8x-plan`.

## What came from the mePro skills, and what did not

| mePro skill | In this kit as | Why |
|---|---|---|
| mepro-task | `/8x-plan` | read every source, survey, ask once, push back, write a self-contained plan |
| mepro-implement | `/8x-build` | test-first, typecheck gate, verify in the running app; commits per green step because 8x reads the Git history |
| mepro-qa | `/8x-qa` | click-paths with expected results, negative cases, data that would hide bugs, real results only |
| mepro-review | `/8x-review` | static, supply-chain aware, every finding verified with file:line |
| mepro-demo-video + release-notes | `/8x-ship` | storyboard first, audience-led script, plain note; you record the Loom yourself (camera on) |
| guard hook + guard-secrets.sh | `.claude/hooks/guard.js`, `scripts/guard-secrets.sh` | no blanket git add, no secret reads, no force push, no live Stripe, key scan before every commit |
| production-pr, production-qa, release-notes (Slack), mobile-test, Jira and worktree scripts | not copied | mePro-specific: Jira, three repos, release branches, Android over adb, local GoTrue |

Nothing mePro-specific (repo names, PHI rules, Jira, clinic data) is in this kit.
