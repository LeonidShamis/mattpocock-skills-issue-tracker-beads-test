import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { createHabit as createHabitVia, startTestApp, type TestApp } from "./helpers";

let app: TestApp;
beforeEach(() => {
  app = startTestApp();
});
afterEach(() => app.cleanup());

const createHabit = (name: string) => createHabitVia(app, name);

function archive(id: number | string) {
  return fetch(`${app.baseUrl}/api/habits/${id}/archive`, { method: "POST" });
}

describe("POST /api/habits/:id/archive", () => {
  test("archives an active habit", async () => {
    const habit = await createHabit("Read");
    const res = await archive(habit.id);
    expect(res.status).toBe(200);
    const archived = await res.json();
    expect(archived.id).toBe(habit.id);
    expect(archived.archived_at).not.toBeNull();
  });

  test("returns 404 for an unknown id", async () => {
    const res = await archive(999);
    expect(res.status).toBe(404);
    expect(typeof (await res.json()).error).toBe("string");
  });

  test("returns 404 for an already-archived habit", async () => {
    const habit = await createHabit("Read");
    expect((await archive(habit.id)).status).toBe(200);
    const res = await archive(habit.id);
    expect(res.status).toBe(404);
  });

  test("archived habits are excluded from GET /api/habits", async () => {
    const keep = await createHabit("Keep");
    const drop = await createHabit("Drop");
    await archive(drop.id);
    const res = await fetch(`${app.baseUrl}/api/habits`);
    const ids = (await res.json()).map((h: { id: number }) => h.id);
    expect(ids).toEqual([keep.id]);
  });

  test("archived habits are included with ?all=1", async () => {
    const keep = await createHabit("Keep");
    const drop = await createHabit("Drop");
    await archive(drop.id);
    const res = await fetch(`${app.baseUrl}/api/habits?all=1`);
    const ids = (await res.json()).map((h: { id: number }) => h.id);
    expect(ids).toEqual([drop.id, keep.id]);
  });

  test("an archived habit's name can be reused by a new habit", async () => {
    const first = await createHabit("Read");
    await archive(first.id);
    const res = await fetch(`${app.baseUrl}/api/habits`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Read" }),
    });
    expect(res.status).toBe(201);
  });
});
