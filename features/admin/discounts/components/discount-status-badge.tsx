import { Badge } from "@/components/ui/badge";

import { DISCOUNT_STATUS_LABELS, type DiscountStatus } from "../status";

const tone = {
  live: "success",
  scheduled: "info",
  expired: "neutral",
  "used-up": "neutral",
  inactive: "warning",
} as const;

export function DiscountStatusBadge({ status }: { status: DiscountStatus }) {
  return <Badge tone={tone[status]}>{DISCOUNT_STATUS_LABELS[status]}</Badge>;
}
