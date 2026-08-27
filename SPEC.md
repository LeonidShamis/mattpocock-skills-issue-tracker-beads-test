# Cadence: a daily habit tracker (SPEC)

Cadence is a small full-stack web app for tracking daily habits: create a habit, check it off each day, and watch your streaks grow. It exists as a realistic end-to-end scenario for exercising the Beads (`bd`) issue tracker through the full spec, tickets, implement, review flow: epics, user stories, sub-tasks, and blocking dependencies.

## Stack (fixed, not up for debate during implementation)

- **Runtime**: Bun (TypeScript throughout). Zero external dependencies: no npm installs.
- **API**: `Bun.serve` HTTP server. JSON request/response bodies.
- **Storage**: `bun:sqlite`, database file at `data/cadence.db` (git-ignored). Schema created idempotently at startup.
- **Frontend**: a single static page (vanilla HTML/CSS/JS) served by the same server at `/`. No framework, no build step.
- **Tests**: `bun:test`. Integration tests boot the real server on an ephemeral port against a temporary database file and speak real HTTP. The streak algorithm gets direct unit tests.

## Design decisions

- **Dates are `YYYY-MM-DD` strings in server-local time.** No timezones, no `Date` arithmetic in storage; the streak algorithm works on date strings. This is the kind of decision that gets recorded as a `decision` issue in the tracker.
- Habits are **daily** by definition; there is no cadence field.
- Deleting is out of scope; habits are **archived** instead, preserving check-in history.

## Domain model

- **Habit**: `id` (integer), `name` (string, required, trimmed, 1..80 chars, unique among active habits), `created_at`, `archived_at` (NULL while active).
- **Check-in**: one row per habit per day: `habit_id`, `date` (`YYYY-MM-DD`), unique on `(habit_id, date)`.
- **Streak**: for a habit, the count of consecutive days with a check-in ending **today or yesterday** (a streak survives until a full day is missed). `longest_streak` is the longest such run anywhere in history.

## Epics, stories, and sub-tasks

The work breaks down into three epics. Stories are vertical slices: each cuts through API, storage, UI, and tests, and is demoable on its own. Two stories carry explicit sub-tasks to exercise nested breakdown.

### Epic A: Foundation

- **A1 (story): Walking skeleton.** Repo scaffold (`package.json`, `tsconfig.json`, `.gitignore` for `data/` and `node_modules/`), `src/server.ts` starting `Bun.serve` on `PORT` (default 3000), `GET /api/health` returning `{ "status": "ok" }`, and one integration test proving the server boots and answers. `bun test` green.
- **A2 (story): Persistence layer.** `src/db.ts` opening `bun:sqlite` at a configurable path and applying the schema (habits, checkins, uniqueness constraints) idempotently. Integration test: schema applies twice without error; constraints enforced.

### Epic B: Habit management

- **B1 (story): Create and list habits.**
  - **B1.1 (sub-task): API.** `POST /api/habits` accepting `{ "name": string }` with validation (missing/blank/over-80-chars/duplicate-active name rejected with 400 and a JSON error), `GET /api/habits` returning active habits, newest first.
  - **B1.2 (sub-task): UI.** The page at `/` shows an add-habit form and the active habit list, wired to the API with `fetch`.
- **B2 (story): Archive a habit.** `POST /api/habits/:id/archive` (404 for unknown or already-archived), archived habits excluded from `GET /api/habits` (included with `?all=1`), archive button per habit in the UI.

### Epic C: Check-ins and streaks

- **C1 (story): Daily check-in.** `POST /api/habits/:id/checkins` with optional `{ "date": "YYYY-MM-DD" }` defaulting to today; idempotent (re-posting the same day is a 200 no-op, not an error); 404 for unknown or archived habits; date format validated. A "done today" toggle per habit in the UI showing today's state.
- **C2 (story): Streaks and stats.**
  - **C2.1 (sub-task): Streak algorithm.** `src/streaks.ts`, a pure function from a sorted list of check-in dates plus "today" to `{ current, longest }`. Unit-tested against: empty history, single day, run ending today, run ending yesterday (still alive), run broken two days ago (dead), and a longest run in the past exceeding the current one.
  - **C2.2 (sub-task): Stats endpoint.** `GET /api/habits/:id/stats` returning `{ "current_streak": n, "longest_streak": n, "total_checkins": n }`, 404 rules as in C1.
- **C3 (story): Dashboard.** The habit list at `/` shows each habit's current streak as a badge and total check-ins, fetched from the stats endpoint; checking in refreshes the badge without a manual reload.

## Dependency graph

Blocking edges (a ticket starts only when its blockers are closed):

- A2 blocked by A1
- B1 blocked by A2 (B1.1 blocked by A2; B1.2 blocked by B1.1)
- B2 blocked by B1
- C1 blocked by B1
- C2 blocked by C1 (C2.1 blocked by C1; C2.2 blocked by C2.1)
- C3 blocked by C2 and B2

So A1 is the only immediately startable ticket, the B and C chains fan out after B1, and C3 is the terminal join.

## Acceptance for the whole scope

- `bun test` passes with integration coverage of every endpoint and unit coverage of the streak algorithm.
- `bun run src/server.ts` serves a usable dashboard at `http://localhost:3000/`: add a habit, check it off, archive it, see streaks.
- No runtime dependencies in `package.json`.
- Every ticket in the tracker is closed with a reason, and the epics report all children complete.
