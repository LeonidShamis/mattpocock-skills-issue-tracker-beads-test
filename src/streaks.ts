export interface Streaks {
  current: number;
  longest: number;
}

/**
 * Ordinal day number for a YYYY-MM-DD string; consecutive dates differ by 1.
 * Pure integer arithmetic (days-from-civil), per the recorded decision that
 * the streak algorithm works on date strings without Date arithmetic.
 */
function dayNumber(date: string): number {
  const [year, month, day] = date.split("-").map(Number) as [
    number,
    number,
    number,
  ];
  const shiftedYear = month <= 2 ? year - 1 : year;
  const era = Math.floor(shiftedYear / 400);
  const yearOfEra = shiftedYear - era * 400;
  const dayOfYear =
    Math.floor((153 * (month + (month > 2 ? -3 : 9)) + 2) / 5) + day - 1;
  const dayOfEra =
    yearOfEra * 365 +
    Math.floor(yearOfEra / 4) -
    Math.floor(yearOfEra / 100) +
    dayOfYear;
  return era * 146_097 + dayOfEra - 719_468;
}

/**
 * Compute current and longest streaks from a sorted (ascending, unique) list
 * of check-in dates. A streak is alive while its last day is today or
 * yesterday; it dies once a full day has been missed.
 */
export function computeStreaks(dates: string[], today: string): Streaks {
  let longest = 0;
  let runLength = 0;
  let previousDay = Number.NaN;
  let lastRunEnd = Number.NaN;

  for (const date of dates) {
    const day = dayNumber(date);
    runLength = day === previousDay + 1 ? runLength + 1 : 1;
    if (runLength > longest) longest = runLength;
    previousDay = day;
    lastRunEnd = day;
  }

  const todayDay = dayNumber(today);
  const currentAlive = todayDay - lastRunEnd <= 1;
  return { current: currentAlive ? runLength : 0, longest };
}
