import { Database } from "bun:sqlite";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";

const SCHEMA = `
CREATE TABLE IF NOT EXISTS habits (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  archived_at TEXT
);

CREATE UNIQUE INDEX IF NOT EXISTS habits_active_name
  ON habits (name) WHERE archived_at IS NULL;

CREATE TABLE IF NOT EXISTS checkins (
  habit_id INTEGER NOT NULL REFERENCES habits (id),
  date TEXT NOT NULL,
  PRIMARY KEY (habit_id, date)
);
`;

export const DEFAULT_DB_PATH = "data/cadence.db";

/** Open (creating if needed) the SQLite database and apply the schema idempotently. */
export function openDb(path: string = DEFAULT_DB_PATH): Database {
  mkdirSync(dirname(path), { recursive: true });
  const db = new Database(path, { create: true });
  db.run("PRAGMA journal_mode = WAL");
  db.run("PRAGMA foreign_keys = ON");
  db.run(SCHEMA);
  return db;
}
