import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

export const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-sm px-2 py-px text-xs font-medium whitespace-nowrap",
  {
    variants: {
      tone: {
        neutral: "bg-surface-muted text-ink",
        outline: "border border-border-strong text-ink-muted",
        accent: "bg-accent-soft text-ink",
        success: "bg-success-soft text-success",
        warning: "bg-warning-soft text-warning",
        danger: "bg-danger-soft text-danger",
        info: "bg-info-soft text-info",
      },
    },
    defaultVariants: { tone: "neutral" },
  },
);

export interface BadgeProps extends ComponentProps<"span">, VariantProps<typeof badgeVariants> {}

export function Badge({ className, tone, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ tone }), className)} {...props} />;
}

export const ORDER_STATUSES = [
  "PENDING",
  "PAID",
  "FULFILLED",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
  "REFUNDED",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

const orderStatusStyle: Record<OrderStatus, { label: string; tone: NonNullable<BadgeProps["tone"]> }> = {
  PENDING: { label: "Pending", tone: "warning" },
  PAID: { label: "Paid", tone: "info" },
  FULFILLED: { label: "Fulfilled", tone: "neutral" },
  SHIPPED: { label: "Shipped", tone: "accent" },
  DELIVERED: { label: "Delivered", tone: "success" },
  CANCELLED: { label: "Cancelled", tone: "danger" },
  REFUNDED: { label: "Refunded", tone: "danger" },
};

/** Status is always spelled out in text: color is never the only signal. */
export function OrderStatusBadge({
  status,
  label,
  className,
}: {
  status: OrderStatus;
  /** Overrides the staff wording, e.g. "Packed" instead of "Fulfilled" for customers. */
  label?: string;
  className?: string;
}) {
  const style = orderStatusStyle[status];
  return (
    <Badge tone={style.tone} className={className}>
      <span aria-hidden="true" className="size-[6px] rounded-full bg-current" />
      {label ?? style.label}
    </Badge>
  );
}

export type ProductStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";

const productStatusStyle: Record<ProductStatus, { label: string; tone: NonNullable<BadgeProps["tone"]> }> = {
  DRAFT: { label: "Draft", tone: "warning" },
  PUBLISHED: { label: "Published", tone: "success" },
  ARCHIVED: { label: "Archived", tone: "neutral" },
};

export function ProductStatusBadge({ status, className }: { status: ProductStatus; className?: string }) {
  const style = productStatusStyle[status];
  return (
    <Badge tone={style.tone} className={className}>
      <span aria-hidden="true" className="size-[6px] rounded-full bg-current" />
      {style.label}
    </Badge>
  );
}
