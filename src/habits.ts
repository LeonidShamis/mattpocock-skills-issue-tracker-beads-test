import type { Database } from "bun:sqlite";

export interface Habit {
  id: number;
  name: string;
  created_at: string;
  archived_at: string | null;
}

export type CreateHabitResult =
  | { ok: true; habit: Habit }
  | { ok: false; error: string };

export const MAX_NAME_LENGTH = 80;

export function createHabit(db: Database, name: unknown): CreateHabitResult {
  if (typeof name !== "string" || name.trim() === "") {
    return { ok: false, error: "name is required" };
  }
  const trimmed = name.trim();
  if (trimmed.length > MAX_NAME_LENGTH) {
    return {
      ok: false,
      error: `name must be at most ${MAX_NAME_LENGTH} characters`,
    };
  }
  try {
    const habit = db
      .query<Habit, [string]>(
        "INSERT INTO habits (name) VALUES (?) RETURNING *",
      )
      .get(trimmed)!;
    return { ok: true, habit };
  } catch (error) {
    // The partial unique index on active names is the source of truth.
    if (
      error instanceof Error &&
      error.message.includes("UNIQUE constraint failed")
    ) {
      return { ok: false, error: `a habit named "${trimmed}" already exists` };
    }
    throw error;
  }
}

/** Look up a habit that exists and is not archived. */
export function getActiveHabit(db: Database, id: number): Habit | null {
  return db
    .query<Habit, [number]>(
      "SELECT * FROM habits WHERE id = ? AND archived_at IS NULL",
    )
    .get(id);
}

/** Archive an active habit. Returns null when the id is unknown or already archived. */
export function archiveHabit(db: Database, id: number): Habit | null {
  return db
    .query<Habit, [number]>(
      "UPDATE habits SET archived_at = datetime('now') WHERE id = ? AND archived_at IS NULL RETURNING *",
    )
    .get(id);
}

export interface HabitListItem extends Habit {
  checked_today: boolean;
}

export function listHabits(
  db: Database,
  { includeArchived = false, today }: { includeArchived?: boolean; today: string },
): HabitListItem[] {
  const where = includeArchived ? "" : "WHERE archived_at IS NULL";
  return db
    .query<Habit & { checked_today: 0 | 1 }, [string]>(
      `SELECT habits.*,
              EXISTS (
                SELECT 1 FROM checkins
                WHERE checkins.habit_id = habits.id AND checkins.date = ?
              ) AS checked_today
       FROM habits ${where} ORDER BY id DESC`,
    )
    .all(today)
    .map((row) => ({ ...row, checked_today: row.checked_today === 1 }));
}
