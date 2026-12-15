/**
 * The analytics date range, kept in the URL: a preset (?range=30d) or custom
 * days (?from=2026-01-01&to=2026-03-31). Days are calendar days in Manila.
 * Pure, so the rules are easy to test.
 */

import { manilaDay } from "../dashboard/metrics";

export const RANGE_PRESETS = ["7d", "30d", "90d", "12m", "ytd"] as const;
export type RangePreset = (typeof RANGE_PRESETS)[number];

export const PRESET_LABELS: Record<RangePreset, string> = {
  "7d": "Last 7 days",
  "30d": "Last 30 days",
  "90d": "Last 90 days",
  "12m": "Last 12 months",
  ytd: "Year to date",
};

export const MAX_RANGE_DAYS = 731;

export type Granularity = "day" | "week" | "month";

export interface DayRange {
  from: string;
  to: string;
}

export interface AnalyticsRange extends DayRange {
  preset: RangePreset | null;
  days: number;
  granularity: Granularity;
  /** The same number of days just before. */
  previous: DayRange;
  /** Why a custom range was ignored, shown next to the picker. */
  error: string | null;
}

const DAY_MS = 86_400_000;
const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function shiftDay(day: string, days: number): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS) + 1;
}

function isRealDay(value: string): boolean {
  return DAY_PATTERN.test(value) && new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value;
}

/** Daily up to a month, weekly up to half a year, monthly beyond. */
export function granularityFor(days: number): Granularity {
  if (days <= 31) return "day";
  if (days <= 184) return "week";
  return "month";
}

function presetRange(preset: RangePreset, today: string): DayRange {
  switch (preset) {
    case "7d":
      return { from: shiftDay(today, -6), to: today };
    case "30d":
      return { from: shiftDay(today, -29), to: today };
    case "90d":
      return { from: shiftDay(today, -89), to: today };
    case "12m":
      return { from: shiftDay(today, -364), to: today };
    case "ytd":
      return { from: `${today.slice(0, 4)}-01-01`, to: today };
  }
}

function build(range: DayRange, preset: RangePreset | null, error: string | null): AnalyticsRange {
  const days = daysBetween(range.from, range.to);
  return {
    ...range,
    preset,
    days,
    granularity: granularityFor(days),
    previous: { from: shiftDay(range.from, -days), to: shiftDay(range.from, -1) },
    error,
  };
}

export function parseAnalyticsRange(
  params: { range?: string; from?: string; to?: string },
  now: Date,
): AnalyticsRange {
  const today = manilaDay(now);
  const preset = RANGE_PRESETS.find((candidate) => candidate === params.range);
  if (preset) return build(presetRange(preset, today), preset, null);

  const { from, to } = params;
  if (from === undefined && to === undefined) return build(presetRange("30d", today), "30d", null);

  const fallback = (error: string) => build(presetRange("30d", today), "30d", error);
  if (!from || !to || !isRealDay(from) || !isRealDay(to))
    return fallback("Choose both a start and an end date.");
  if (from > to) return fallback("The start date must be on or before the end date.");
  if (to > today) return fallback("The end date can’t be in the future.");
  if (daysBetween(from, to) > MAX_RANGE_DAYS) return fallback("Choose a range of two years or less.");
  return build({ from, to }, null, null);
}

/** The bucket a day falls in: itself, its ISO week's Monday, or the 1st of its month. */
export function bucketOf(day: string, granularity: Granularity): string {
  if (granularity === "day") return day;
  if (granularity === "month") return `${day.slice(0, 7)}-01`;
  const weekday = new Date(`${day}T00:00:00Z`).getUTCDay(); // 0 = Sunday
  return shiftDay(day, -((weekday + 6) % 7));
}

/** Every bucket from the one containing `from` to the one containing `to`. */
export function bucketsBetween(range: DayRange, granularity: Granularity): string[] {
  const buckets: string[] = [];
  const last = bucketOf(range.to, granularity);
  let bucket = bucketOf(range.from, granularity);
  while (bucket <= last) {
    buckets.push(bucket);
    bucket =
      granularity === "day"
        ? shiftDay(bucket, 1)
        : granularity === "week"
          ? shiftDay(bucket, 7)
          : bucketOf(shiftDay(bucket, 31), "month");
  }
  return buckets;
}
