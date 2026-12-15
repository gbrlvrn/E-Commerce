/**
 * Dashboard maths, kept pure so it is easy to test. Days are calendar days in
 * the store's time zone (Asia/Manila, UTC+8, no daylight saving).
 */

export const DASHBOARD_RANGES = [7, 30, 90] as const;
export type DashboardRange = (typeof DASHBOARD_RANGES)[number];

const MANILA_OFFSET_MS = 8 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** YYYY-MM-DD of an instant in Manila. */
export function manilaDay(date: Date): string {
  return new Date(date.getTime() + MANILA_OFFSET_MS).toISOString().slice(0, 10);
}

/** The UTC instant of Manila midnight starting a YYYY-MM-DD day. */
export function manilaMidnight(day: string): Date {
  return new Date(Date.parse(`${day}T00:00:00Z`) - MANILA_OFFSET_MS);
}

function shiftDay(day: string, days: number): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

export interface Period {
  /** First day included, YYYY-MM-DD. */
  from: string;
  /** Last day included (today for the current period). */
  to: string;
  /** Half-open instant bounds for SQL: [start, end). */
  start: Date;
  end: Date;
}

/**
 * The current period (the last `days` days, today included) and the one
 * before it. The previous period is cut at the same time of day as now, so a
 * Tuesday morning isn't compared with a whole previous Tuesday.
 */
export function periods(days: number, now: Date): { current: Period; previous: Period } {
  const today = manilaDay(now);
  const from = shiftDay(today, -(days - 1));
  const previousFrom = shiftDay(from, -days);
  const elapsedToday = now.getTime() - manilaMidnight(today).getTime();
  return {
    current: { from, to: today, start: manilaMidnight(from), end: now },
    previous: {
      from: previousFrom,
      to: shiftDay(from, -1),
      start: manilaMidnight(previousFrom),
      end: new Date(manilaMidnight(shiftDay(from, -1)).getTime() + elapsedToday),
    },
  };
}

/** Fractional change, or null when there is no prior value to compare with. */
export function change(current: number, previous: number): number | null {
  if (previous === 0) return current === 0 ? 0 : null;
  return (current - previous) / previous;
}

/** Every day from `from` to `to`, with zero where the query returned nothing. */
export function fillDays(
  from: string,
  to: string,
  values: ReadonlyMap<string, number>,
): { day: string; value: number }[] {
  const days: { day: string; value: number }[] = [];
  for (let day = from; day <= to; day = shiftDay(day, 1)) days.push({ day, value: values.get(day) ?? 0 });
  return days;
}

export function averageOrderValue(revenueCents: number, orders: number): number {
  return orders === 0 ? 0 : Math.round(revenueCents / orders);
}

/** Orders per visit. Null without visits (tracking off, or a brand-new store). */
export function conversionRate(orders: number, visits: number): number | null {
  return visits === 0 ? null : orders / visits;
}

export function parseRange(value: string | undefined): DashboardRange {
  return DASHBOARD_RANGES.find((range) => String(range) === value) ?? 30;
}
