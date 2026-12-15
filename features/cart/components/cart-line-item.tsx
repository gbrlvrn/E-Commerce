"use client";

import { X } from "lucide-react";
import { m } from "motion/react";
import Image from "next/image";
import Link from "next/link";

import { QuantityStepper } from "@/components/ui/quantity-stepper";
import { formatMoney } from "@/lib/money";
import { transitions } from "@/lib/motion";
import { cn } from "@/lib/utils";

import { useCartStore } from "../store";
import type { CartLine } from "../types";
import { useCartActions } from "../use-cart";

interface CartLineItemProps {
  line: CartLine;
  size?: "sm" | "md";
  /** Closes the drawer when the product link is followed. */
  onNavigate?: () => void;
}

export function CartLineItem({ line, size = "md", onNavigate }: CartLineItemProps) {
  const { setQuantity, remove } = useCartActions();
  const busy = useCartStore((state) => state.pending.has(line.variantId));
  const href = `/products/${line.slug}`;
  const lowStock = line.stock <= 3;
  const onSale = line.compareAtCents !== null && line.compareAtCents > line.unitPriceCents;

  return (
    <m.li
      layout="position"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, height: 0, marginBottom: 0, transition: transitions.base }}
      transition={transitions.base}
      className="overflow-hidden"
      aria-busy={busy || undefined}
    >
      <div className="flex gap-4 py-4">
        <Link
          href={href}
          onClick={onNavigate}
          tabIndex={-1}
          aria-hidden="true"
          className={cn(
            "relative shrink-0 overflow-hidden rounded-sm bg-surface-muted",
            size === "sm" ? "h-[100px] w-[80px]" : "h-[150px] w-[120px]",
          )}
        >
          {line.image ? (
            <Image
              src={line.image.url}
              alt=""
              fill
              sizes={size === "sm" ? "80px" : "120px"}
              placeholder={line.image.blurDataUrl ? "blur" : "empty"}
              blurDataURL={line.image.blurDataUrl ?? undefined}
              className="object-cover"
            />
          ) : null}
        </Link>

        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 flex-col gap-1">
              <Link
                href={href}
                onClick={onNavigate}
                className="rounded-xs text-sm font-medium text-ink hover:underline hover:underline-offset-4 focus-visible:focus-ring"
              >
                {line.productName}
              </Link>
              <p className="text-sm text-ink-muted">{line.variantTitle}</p>
              <p className="flex items-baseline gap-2 text-sm tabular">
                <span className={cn(onSale ? "text-accent" : "text-ink-muted")}>
                  {formatMoney(line.unitPriceCents)}
                </span>
                {onSale && line.compareAtCents !== null ? (
                  <s className="text-xs text-ink-subtle">
                    <span className="sr-only">Was </span>
                    {formatMoney(line.compareAtCents)}
                  </s>
                ) : null}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void remove(line.variantId)}
              className="-mt-2 -mr-2 inline-flex size-touch shrink-0 press items-center justify-center rounded-md text-ink-muted hover:bg-surface-muted hover:text-ink focus-visible:focus-ring"
            >
              <X aria-hidden="true" size={16} strokeWidth={1.5} />
              <span className="sr-only">
                Remove {line.productName}, {line.variantTitle}
              </span>
            </button>
          </div>

          <div className="mt-auto flex items-end justify-between gap-3">
            <QuantityStepper
              value={line.quantity}
              onChange={(quantity) => void setQuantity(line.variantId, quantity)}
              min={1}
              max={line.stock}
              size="sm"
              label={`Quantity of ${line.productName}, ${line.variantTitle}`}
            />
            <p className="text-sm font-medium text-ink tabular">{formatMoney(line.lineTotalCents)}</p>
          </div>
          {lowStock ? (
            <p className="text-xs text-warning">
              {line.quantity >= line.stock
                ? `That’s the last ${line.stock === 1 ? "one" : line.stock} in stock.`
                : `Only ${line.stock} left.`}
            </p>
          ) : null}
        </div>
      </div>
    </m.li>
  );
}
