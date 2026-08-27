import type { Database } from "bun:sqlite";
import { getActiveHabit } from "./habits";
import { computeStreaks } from "./streaks";

export interface Checkin {
  habit_id: number;
  date: string;
}

/** Today as a YYYY-MM-DD string in server-local time (see the recorded date decision). */
export function todayLocal(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

const DAYS_IN_MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/** True for well-formed YYYY-MM-DD strings naming a real calendar date. */
export function isValidDate(value: string): boolean {
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12) return false;
  const maxDay =
    month === 2 && isLeapYear(year) ? 29 : DAYS_IN_MONTH[month - 1]!;
  return day >= 1 && day <= maxDay;
}

export interface HabitStats {
  current_streak: number;
  longest_streak: number;
  total_checkins: number;
}

/** Stats for an active habit; null when the id is unknown or archived. */
export function getHabitStats(
  db: Database,
  habitId: number,
  today: string,
): HabitStats | null {
  if (!getActiveHabit(db, habitId)) return null;

  // YYYY-MM-DD sorts lexicographically in chronological order.
  const dates = db
    .query<{ date: string }, [number]>(
      "SELECT date FROM checkins WHERE habit_id = ? ORDER BY date",
    )
    .all(habitId)
    .map((row) => row.date);

  const { current, longest } = computeStreaks(dates, today);
  return {
    current_streak: current,
    longest_streak: longest,
    total_checkins: dates.length,
  };
}

export type RecordCheckinResult =
  | { ok: true; checkin: Checkin; created: boolean }
  | { ok: false; status: 400 | 404; error: string };

/**
 * Record a check-in for an active habit, defaulting to today.
 * Idempotent: re-recording an existing day succeeds with created=false.
 */
export function recordCheckin(
  db: Database,
  habitId: number,
  date: unknown,
): RecordCheckinResult {
  if (!getActiveHabit(db, habitId)) {
    return { ok: false, status: 404, error: "habit not found" };
  }

  let day: string;
  if (date === undefined) {
    day = todayLocal();
  } else if (typeof date !== "string" || !isValidDate(date)) {
    return {
      ok: false,
      status: 400,
      error: "date must be a valid YYYY-MM-DD string",
    };
  } else {
    day = date;
  }

  // Future days would register as the "last run" and mask the live streak.
  if (day > todayLocal()) {
    return { ok: false, status: 400, error: "date must not be in the future" };
  }

  const inserted = db
    .query<Checkin, [number, string]>(
      "INSERT INTO checkins (habit_id, date) VALUES (?, ?) ON CONFLICT DO NOTHING RETURNING *",
    )
    .get(habitId, day);
  if (inserted) {
    return { ok: true, checkin: inserted, created: true };
  }
  return { ok: true, checkin: { habit_id: habitId, date: day }, created: false };
}
