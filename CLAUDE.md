# Project Instructions for AI Agents

This file provides instructions and context for AI coding agents working on this project.

<!-- BEGIN BEADS INTEGRATION v:1 profile:minimal hash:6cd5cc61 -->
## Beads Issue Tracker

This project uses **bd (beads)** for issue tracking. Run `bd prime` to see full workflow context and commands.

### Quick Reference

```bash
bd ready              # Find available work
bd show <id>          # View issue details
bd update <id> --claim  # Claim work
bd close <id>         # Complete work
```

### Rules

- Use `bd` for ALL task tracking — do NOT use TodoWrite, TaskCreate, or markdown TODO lists
- Run `bd prime` for detailed command reference and session close protocol
- Use `bd remember` for persistent knowledge — do NOT use MEMORY.md files

**Architecture in one line:** issues live in a local Dolt DB; sync uses `refs/dolt/data` on your git remote; `.beads/issues.jsonl` is a passive export. See https://github.com/gastownhall/beads/blob/main/docs/SYNC_CONCEPTS.md for details and anti-patterns.

## Agent Context Profiles

The managed Beads block is task-tracking guidance, not permission to override repository, user, or orchestrator instructions.

- **Conservative (default)**: Use `bd` for task tracking. Do not run git commits, git pushes, or Dolt remote sync unless explicitly asked. At handoff, report changed files, validation, and suggested next commands.
- **Minimal**: Keep tool instruction files as pointers to `bd prime`; use the same conservative git policy unless active instructions say otherwise.
- **Team-maintainer**: Only when the repository explicitly opts in, agents may close beads, run quality gates, commit, and push as part of session close. A current "do not commit" or "do not push" instruction still wins.

## Session Completion

This protocol applies when ending a Beads implementation workflow. It is subordinate to explicit user, repository, and orchestrator instructions.

1. **File issues for remaining work** - Create beads for anything that needs follow-up
2. **Run quality gates** (if code changed) - Tests, linters, builds
3. **Update issue status** - Close finished work, update in-progress items
4. **Handle git/sync by active profile**:
   ```bash
   # Conservative/minimal/default: report status and proposed commands; wait for approval.
   git status

   # Team-maintainer opt-in only, unless current instructions forbid it:
   git pull --rebase
   git push
   git status
   ```
5. **Hand off** - Summarize changes, validation, issue status, and any blocked sync/commit/push step

**Critical rules:**
- Explicit user or orchestrator instructions override this Beads block.
- Do not commit or push without clear authority from the active profile or the current user request.
- If a required sync or push is blocked, stop and report the exact command and error.
<!-- END BEADS INTEGRATION -->

## Agent skills

### Issue tracker

Issues are tracked in Beads (the `bd` CLI, database under `.beads/`). See `docs/agents/issue-tracker.md`.

### Triage labels

The five canonical roles map to identical label strings. See `docs/agents/triage-labels.md`.

### Domain docs

single-context. See `docs/agents/domain.md`.


## Build & Test

No install step: the app has zero runtime dependencies.

```bash
bun test                          # full suite: integration over real HTTP, plus unit tests
bun test tests/streaks.test.ts    # a single file
bun run src/server.ts             # serve http://localhost:3000 (override with PORT)
```

## Architecture Overview

Cadence is a Bun full-stack habit tracker (requirements in `SPEC.md`). `src/server.ts` wires `Bun.serve` routes to the modules: `db.ts` (bun:sqlite, idempotent schema), `habits.ts` (create/list/archive), `checkins.ts` (check-in recording, stats, date utilities), and `streaks.ts` (the pure streak algorithm). The vanilla-JS frontend in `public/` is served at `/` by the same server. Tests boot the real server on ephemeral ports against temporary database files; `data/cadence.db` is the runtime database and is never touched by tests.

## Conventions & Patterns

- Dates are `YYYY-MM-DD` strings in server-local time; no `Date` arithmetic in storage or the streak algorithm (recorded decision: see `SPEC.md` and the closed `decision` issue in `bd`). Future dates are rejected at the API.
- Zero runtime dependencies; TypeScript everywhere except the no-build static frontend.
- API errors are JSON `{ "error": string }` with 400/404 status codes.
- Tests speak real HTTP through the shared helpers in `tests/helpers.ts` (`startTestApp`, `postHabit`, `createHabit`, `postCheckin`).
