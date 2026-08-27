import { afterAll, describe, expect, test } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openDb } from "../src/db";

const dir = mkdtempSync(join(tmpdir(), "cadence-db-test-"));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe("openDb", () => {
  test("applies the schema idempotently (open twice without error)", () => {
    const path = join(dir, "idempotent.db");
    const first = openDb(path);
    first.close();
    const second = openDb(path);
    const tables = second
      .query<{ name: string }, []>(
        "SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name",
      )
      .all()
      .map((row) => row.name);
    second.close();
    expect(tables).toContain("habits");
    expect(tables).toContain("checkins");
  });

  test("rejects a duplicate check-in for the same habit and date", () => {
    const db = openDb(join(dir, "checkin-unique.db"));
    db.run("INSERT INTO habits (name) VALUES ('Read')");
    db.run("INSERT INTO checkins (habit_id, date) VALUES (1, '2026-08-27')");
    expect(() =>
      db.run("INSERT INTO checkins (habit_id, date) VALUES (1, '2026-08-27')"),
    ).toThrow();
    db.close();
  });

  test("rejects a duplicate active habit name but allows reuse after archive", () => {
    const db = openDb(join(dir, "name-unique.db"));
    db.run("INSERT INTO habits (name) VALUES ('Read')");
    expect(() => db.run("INSERT INTO habits (name) VALUES ('Read')")).toThrow();
    db.run("UPDATE habits SET archived_at = '2026-08-27' WHERE name = 'Read'");
    expect(() =>
      db.run("INSERT INTO habits (name) VALUES ('Read')"),
    ).not.toThrow();
    db.close();
  });
});
