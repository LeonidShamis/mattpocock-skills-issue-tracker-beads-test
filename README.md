# mattpocock-skills Beads issue-tracker test

This repository is an end-to-end validation of **Beads as a first-class issue tracker** for [mattpocock-skills](https://github.com/LeonidShamis/mattpocock-skills), the fork of [mattpocock/skills](https://github.com/mattpocock/skills) that adds an `issue-tracker-beads.md` seed template to `setup-matt-pocock-skills` (fork commit `dc8d051`, pushed to `LeonidShamis/mattpocock-skills`).

The question under test: can the full engineering flow of those skills (spec, tickets, implementation, review) run entirely against a [Beads](https://github.com/gastownhall/beads) database via the `bd` CLI, using the new template, with issue statuses driven correctly at every step?

**Answer: yes.** 19 of 19 issues closed through the tracker, 45 of 45 tests green, and every Beads feature the template documents was exercised for real.

## What was tested

The fork adds Beads alongside GitHub, GitLab, and local markdown as a ready-made tracker option:

- `skills/engineering/setup-matt-pocock-skills/issue-tracker-beads.md`: `bd` CLI conventions (create/read/list/comment/label/close), native blocking edges (`bd dep`, with `bd ready` as the frontier), a triage rule pairing the canonical labels with Beads statuses, and wayfinding operations built on an epic map with parent-child ticket ids.
- Setup proposes Beads automatically when a repo has a `.beads/` directory.

Every command in the template was verified against `bd` v1.2.2 before this test began.

## The scenario: Cadence

[SPEC.md](./SPEC.md) defines **Cadence**, a small but real full-stack habit tracker chosen to force a rich ticket structure:

- **Stack**: Bun, `Bun.serve`, `bun:sqlite`, a vanilla static frontend, `bun:test`, zero runtime dependencies.
- **Structure**: 3 epics, 7 user stories, 4 sub-tasks, 1 recorded design decision, and an 11-edge dependency graph in which A1 is the only startable ticket and C3 is the terminal join.

## How the test ran

1. **Setup**: `git init` + `bd init --prefix cad`, then the `setup-matt-pocock-skills` flow wrote `docs/agents/issue-tracker.md` from the new Beads template (plus triage labels and domain-doc config). The skills plugin was installed from the local fork checkout so the new template was the one under test.
2. **`/to-tickets`** read SPEC.md and published all 15 issues to Beads: epics as `epic` parents, stories as `story` children, sub-tasks as `task` grandchildren (three-level hierarchical ids such as `cad-7f5.1.1`), all 11 blocking edges via `--deps`, `ready-for-agent` labels on the 9 implementable tickets, and the dates decision as a closed `decision` issue. `bd ready` correctly showed exactly one startable ticket.
3. **`/implement`** worked the frontier in strict dependency order (A1, A2, B1.1, B1.2, B2, C1, C2.1, C2.2, C3), claiming each ticket with `bd update --claim` (status `in_progress`, assignee set), closing each with `bd close --reason`, and closing container stories and epics as their children completed. Closing a blocker was observed to unlock the next ticket in `bd ready` every single time.
4. **`/code-review`** ran a two-axis review (standards and spec) over the implementation. Its four actionable findings were filed back into Beads as `bug` and `chore` issues, claimed atomically in one `bd update --claim` call, fixed, and closed with reasons. The substantive find: future-dated check-ins could mask a live streak; now rejected with a regression test.

## Final state

```
✓ cad-6kn ● P2 bug createHabit catch-all mislabels non-uniqueness insert failures
✓ cad-7f5 ● P2 epic Epic B: Habit management
├── ✓ cad-7f5.1 ● P2 story B1: Create and list habits
│   ├── ✓ cad-7f5.1.1 ● P2 task B1.1: Create and list habits API
│   └── ✓ cad-7f5.1.2 ● P2 task B1.2: Add-habit form and habit list UI
└── ✓ cad-7f5.2 ● P2 story B2: Archive a habit
✓ cad-df4 ● P2 decision Decision: dates are YYYY-MM-DD strings in server-local time
✓ cad-e3y ● P2 epic Epic A: Foundation
├── ✓ cad-e3y.1 ● P2 story A1: Walking skeleton
└── ✓ cad-e3y.2 ● P2 story A2: Persistence layer
✓ cad-gjg ● P2 epic Epic C: Check-ins and streaks
├── ✓ cad-gjg.1 ● P2 story C1: Daily check-in
├── ✓ cad-gjg.2 ● P2 story C2: Streaks and stats
│   ├── ✓ cad-gjg.2.1 ● P2 task C2.1: Streak algorithm
│   └── ✓ cad-gjg.2.2 ● P2 task C2.2: Stats endpoint
└── ✓ cad-gjg.3 ● P2 story C3: Dashboard
✓ cad-m62 ● P2 chore Fill CLAUDE.md Build & Test, Architecture, Conventions sections
✓ cad-wt7 ● P2 bug Future-dated check-in masks the live streak
✓ cad-y9e ● P2 chore Consolidate duplicated test helpers

Total: 19 issues (0 open, 0 in progress)
```

- Tests: **45 pass, 0 fail** (integration over real HTTP on ephemeral ports with temporary databases, plus unit tests for the streak algorithm).
- Commits: `4191c2e` (bd init) → `3d5aa85` (tracker config + SPEC) → `f28385b` (full implementation) → `0c48123` (review fixes).

## Beads capabilities proven

| Capability | Where it was exercised |
| --- | --- |
| Issue types | `epic`, `story`, `task`, `bug`, `chore`, `decision` all created and closed |
| Parent-child hierarchy | three levels deep (`cad-7f5` → `cad-7f5.1` → `cad-7f5.1.1`), `bd list --parent`, epic progress roll-up |
| Blocking dependencies | 11 edges via `--deps` / `bd dep add`; `bd blocked` shows blockers; closing a blocker frees the dependent |
| Frontier semantics | `bd ready` returned exactly the claimable set at every stage of the build |
| Claiming and status flow | `bd update --claim` (multi-id supported) through open → in_progress → closed with `bd close --reason` |
| Labels | `ready-for-agent` triage labels applied and filtered on |
| Custom types config | `story` enabled via `types.custom` during publishing |

## Running the app

```bash
bun test                # full suite
bun run src/server.ts   # then open http://localhost:3000
```

Add a habit, check it off, watch the streak badge, archive it. The Beads database lives in `.beads/` (local Dolt storage, not tracked by git); browse the full ticket history with `bd list --all` or `bd show <id>`.
