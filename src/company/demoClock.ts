const DAY_MS = 86_400_000;

/** The demo's "today": UTC midnight of `now`. */
export function demoToday(now: Date = new Date()): Date {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

/** The ISO date (yyyy-mm-dd) `n` days from `day`. */
export function daysFrom(day: Date, n: number): string {
  return new Date(day.getTime() + n * DAY_MS).toISOString().slice(0, 10);
}
