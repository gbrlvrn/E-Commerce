/** Where a discount stands right now. Checked in this order: the first match wins. */
export const DISCOUNT_STATUSES = ["inactive", "expired", "used-up", "scheduled", "live"] as const;
export type DiscountStatus = (typeof DISCOUNT_STATUSES)[number];

export const DISCOUNT_STATUS_LABELS: Record<DiscountStatus, string> = {
  live: "Live",
  scheduled: "Scheduled",
  expired: "Expired",
  "used-up": "Used up",
  inactive: "Switched off",
};

export function discountStatus(
  discount: {
    active: boolean;
    startsAt: Date | null;
    endsAt: Date | null;
    usageLimit: number | null;
    usageCount: number;
  },
  now: Date,
): DiscountStatus {
  if (!discount.active) return "inactive";
  if (discount.endsAt && discount.endsAt <= now) return "expired";
  if (discount.usageLimit !== null && discount.usageCount >= discount.usageLimit) return "used-up";
  if (discount.startsAt && discount.startsAt > now) return "scheduled";
  return "live";
}

const percent = (value: number) => `${value}% off`;

/** "15% off" or "₱500 off", from the stored value. */
export function discountValueLabel(
  type: "PERCENTAGE" | "FIXED",
  value: number,
  money: (cents: number) => string,
) {
  return type === "PERCENTAGE" ? percent(value) : `${money(value)} off`;
}
