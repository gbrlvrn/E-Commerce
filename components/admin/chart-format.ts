/** Axis and tooltip formatting shared by the admin charts and their table fallbacks. No chart library here, so it can load eagerly. */
export const compactMoney = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
  notation: "compact",
  maximumFractionDigits: 1,
});
const shortDate = new Intl.DateTimeFormat("en-PH", { month: "short", day: "numeric", timeZone: "UTC" });
const longDate = new Intl.DateTimeFormat("en-PH", {
  weekday: "short",
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});
const monthYear = new Intl.DateTimeFormat("en-PH", { month: "short", year: "numeric", timeZone: "UTC" });
const asDate = (day: string) => new Date(`${day}T00:00:00Z`);

export type ChartGranularity = "day" | "week" | "month";

/** Axis and tooltip labels for a bucket starting on `day`. */
export function bucketLabels(granularity: ChartGranularity) {
  switch (granularity) {
    case "day":
      return {
        column: "Day",
        short: (day: string) => shortDate.format(asDate(day)),
        long: (day: string) => longDate.format(asDate(day)),
      };
    case "week":
      return {
        column: "Week",
        short: (day: string) => shortDate.format(asDate(day)),
        long: (day: string) => `Week of ${shortDate.format(asDate(day))}`,
      };
    case "month":
      return {
        column: "Month",
        short: (day: string) => monthYear.format(asDate(day)),
        long: (day: string) => monthYear.format(asDate(day)),
      };
  }
}
