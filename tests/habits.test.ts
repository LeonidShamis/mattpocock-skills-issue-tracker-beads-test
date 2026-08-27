import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { startTestApp, type TestApp } from "./helpers";

let app: TestApp;
beforeEach(() => {
  app = startTestApp();
});
afterEach(() => app.cleanup());

function createHabit(name: unknown) {
  return fetch(`${app.baseUrl}/api/habits`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name }),
  });
}

describe("POST /api/habits", () => {
  test("creates a habit and returns it", async () => {
    const res = await createHabit("Read");
    expect(res.status).toBe(201);
    const habit = await res.json();
    expect(habit.name).toBe("Read");
    expect(habit.id).toBeGreaterThan(0);
    expect(habit.archived_at).toBeNull();
  });

  test("trims surrounding whitespace from the name", async () => {
    const res = await createHabit("  Meditate  ");
    expect(res.status).toBe(201);
    expect((await res.json()).name).toBe("Meditate");
  });

  test("rejects a missing name with 400 and a JSON error", async () => {
    const res = await fetch(`${app.baseUrl}/api/habits`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    expect(res.status).toBe(400);
    expect(typeof (await res.json()).error).toBe("string");
  });

  test("rejects a blank name with 400 and a JSON error", async () => {
    const res = await createHabit("   ");
    expect(res.status).toBe(400);
    expect(typeof (await res.json()).error).toBe("string");
  });

  test("rejects a name over 80 characters with 400 and a JSON error", async () => {
    const res = await createHabit("x".repeat(81));
    expect(res.status).toBe(400);
    expect(typeof (await res.json()).error).toBe("string");
  });

  test("accepts a name of exactly 80 characters", async () => {
    const res = await createHabit("x".repeat(80));
    expect(res.status).toBe(201);
  });

  test("rejects a duplicate active name with 400 and a JSON error", async () => {
    expect((await createHabit("Read")).status).toBe(201);
    const res = await createHabit("Read");
    expect(res.status).toBe(400);
    expect(typeof (await res.json()).error).toBe("string");
  });

  test("rejects a non-JSON body with 400", async () => {
    const res = await fetch(`${app.baseUrl}/api/habits`, {
      method: "POST",
      body: "not json",
    });
    expect(res.status).toBe(400);
  });
});

describe("GET /api/habits", () => {
  test("returns an empty list initially", async () => {
    const res = await fetch(`${app.baseUrl}/api/habits`);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual([]);
  });

  test("returns active habits newest first", async () => {
    await createHabit("First");
    await createHabit("Second");
    await createHabit("Third");
    const res = await fetch(`${app.baseUrl}/api/habits`);
    const names = (await res.json()).map((h: { name: string }) => h.name);
    expect(names).toEqual(["Third", "Second", "First"]);
  });
});
