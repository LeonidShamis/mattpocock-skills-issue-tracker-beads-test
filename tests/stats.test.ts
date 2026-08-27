import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import {
  createHabit as createHabitVia,
  localDateDaysAgo,
  startTestApp,
  type TestApp,
} from "./helpers";

let app: TestApp;
beforeEach(() => {
  app = startTestApp();
});
afterEach(() => app.cleanup());

const createHabit = (name: string) => createHabitVia(app, name);

async function checkin(id: number, date: string) {
  await fetch(`${app.baseUrl}/api/habits/${id}/checkins`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ date }),
  });
}

function getStats(id: number | string) {
  return fetch(`${app.baseUrl}/api/habits/${id}/stats`);
}

describe("GET /api/habits/:id/stats", () => {
  test("returns zeroes for a habit with no check-ins", async () => {
    const habit = await createHabit("Fresh");
    const res = await getStats(habit.id);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      current_streak: 0,
      longest_streak: 0,
      total_checkins: 0,
    });
  });

  test("computes current, longest, and total from history", async () => {
    const habit = await createHabit("Read");
    // An old 3-day run, a gap, then a live 2-day run ending today.
    for (const daysAgo of [10, 9, 8, 1, 0]) {
      await checkin(habit.id, localDateDaysAgo(daysAgo));
    }
    const res = await getStats(habit.id);
    expect(await res.json()).toEqual({
      current_streak: 2,
      longest_streak: 3,
      total_checkins: 5,
    });
  });

  test("a run ending yesterday still counts as current", async () => {
    const habit = await createHabit("Read");
    await checkin(habit.id, localDateDaysAgo(2));
    await checkin(habit.id, localDateDaysAgo(1));
    const res = await getStats(habit.id);
    expect(await res.json()).toEqual({
      current_streak: 2,
      longest_streak: 2,
      total_checkins: 2,
    });
  });

  test("returns 404 for an unknown habit", async () => {
    const res = await getStats(999);
    expect(res.status).toBe(404);
    expect(typeof (await res.json()).error).toBe("string");
  });

  test("returns 404 for an archived habit", async () => {
    const habit = await createHabit("Read");
    await fetch(`${app.baseUrl}/api/habits/${habit.id}/archive`, {
      method: "POST",
    });
    const res = await getStats(habit.id);
    expect(res.status).toBe(404);
  });
});
