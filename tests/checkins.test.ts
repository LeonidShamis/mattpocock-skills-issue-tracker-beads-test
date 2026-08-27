import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import {
  createHabit as createHabitVia,
  localDateDaysAgo,
  postCheckin,
  startTestApp,
  type TestApp,
} from "./helpers";

let app: TestApp;
beforeEach(() => {
  app = startTestApp();
});
afterEach(() => app.cleanup());

const createHabit = (name: string) => createHabitVia(app, name);
const checkin = (id: number | string, body?: { date?: unknown }) =>
  postCheckin(app, id, body);

describe("POST /api/habits/:id/checkins", () => {
  test("defaults to today in server-local time", async () => {
    const habit = await createHabit("Read");
    const res = await checkin(habit.id);
    expect(res.status).toBe(201);
    const row = await res.json();
    expect(row.habit_id).toBe(habit.id);
    expect(row.date).toBe(localDateDaysAgo(0));
  });

  test("accepts an explicit date", async () => {
    const habit = await createHabit("Read");
    const res = await checkin(habit.id, { date: "2026-08-01" });
    expect(res.status).toBe(201);
    expect((await res.json()).date).toBe("2026-08-01");
  });

  test("re-posting the same day is a 200 no-op", async () => {
    const habit = await createHabit("Read");
    expect((await checkin(habit.id, { date: "2026-08-01" })).status).toBe(201);
    const res = await checkin(habit.id, { date: "2026-08-01" });
    expect(res.status).toBe(200);
    expect((await res.json()).date).toBe("2026-08-01");
  });

  test("rejects a malformed date with 400", async () => {
    const habit = await createHabit("Read");
    for (const date of ["01-08-2026", "2026/08/01", "20260801", 20260801]) {
      const res = await checkin(habit.id, { date });
      expect(res.status).toBe(400);
      expect(typeof (await res.json()).error).toBe("string");
    }
  });

  test("rejects a future date with 400", async () => {
    const habit = await createHabit("Read");
    const res = await checkin(habit.id, { date: localDateDaysAgo(-1) });
    expect(res.status).toBe(400);
    expect(typeof (await res.json()).error).toBe("string");
  });

  test("rejects an impossible calendar date with 400", async () => {
    const habit = await createHabit("Read");
    expect((await checkin(habit.id, { date: "2026-02-30" })).status).toBe(400);
    expect((await checkin(habit.id, { date: "2026-13-01" })).status).toBe(400);
  });

  test("returns 404 for an unknown habit", async () => {
    const res = await checkin(999);
    expect(res.status).toBe(404);
  });

  test("returns 404 for an archived habit", async () => {
    const habit = await createHabit("Read");
    await fetch(`${app.baseUrl}/api/habits/${habit.id}/archive`, {
      method: "POST",
    });
    const res = await checkin(habit.id);
    expect(res.status).toBe(404);
  });
});

describe("GET /api/habits checked_today", () => {
  test("reflects whether each habit has a check-in for today", async () => {
    const done = await createHabit("Done");
    const pending = await createHabit("Pending");
    await checkin(done.id);
    const res = await fetch(`${app.baseUrl}/api/habits`);
    const habits = await res.json();
    const byId = new Map(
      habits.map((h: { id: number; checked_today: boolean }) => [h.id, h]),
    );
    expect((byId.get(done.id) as any).checked_today).toBe(true);
    expect((byId.get(pending.id) as any).checked_today).toBe(false);
  });
});
