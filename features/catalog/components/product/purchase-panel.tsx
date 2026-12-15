"use client";

import { Check, CircleAlert, CircleX } from "lucide-react";
import { AnimatePresence, m } from "motion/react";
import dynamic from "next/dynamic";
import { RadioGroup as RadioGroupPrimitive } from "radix-ui";
import { useEffect, useId, useRef, useState } from "react";

import { clampQuantity, QuantityStepper } from "@/components/ui/quantity-stepper";
import { Skeleton } from "@/components/ui/skeleton";
import { formatMoney } from "@/lib/money";
import { transitions } from "@/lib/motion";
import { cn } from "@/lib/utils";

import { toFacetSlug } from "../../params";
import { swatchColor } from "../../swatches";
import type { CatalogVariant } from "../../types";
import {
  findVariant,
  initialSelection,
  optionValues,
  type Selection,
  selectValue,
  stockLabel,
  stockLevel,
  valueState,
} from "../../variants";
import { AddToCartButton } from "@/features/cart/components/add-to-cart-button";
import { HeartButton } from "@/features/wishlist/components/heart-button";

// Only shown for a sold-out option, and it brings React Hook Form and Zod: fetched when needed.
const NotifyMeForm = dynamic(() => import("./notify-me-form").then((mod) => mod.NotifyMeForm), {
  ssr: false,
  loading: () => <Skeleton className="h-[7.5rem] w-full" />,
});

const colorOptions = new Set(["Glaze", "Color"]);

interface PurchasePanelProps {
  productId: string;
  productName: string;
  optionNames: string[];
  variants: CatalogVariant[];
}

function OptionGroup({
  name,
  values,
  selected,
  variants,
  selection,
  onSelect,
}: {
  name: string;
  values: string[];
  selected: string | undefined;
  variants: CatalogVariant[];
  selection: Selection;
  onSelect: (value: string) => void;
}) {
  const labelId = useId();
  const isColor = colorOptions.has(name);

  return (
    <div className="flex flex-col gap-3">
      <p id={labelId} className="text-sm text-ink-muted">
        {name}: <span className="text-ink">{selected}</span>
      </p>
      <RadioGroupPrimitive.Root
        aria-labelledby={labelId}
        value={selected}
        onValueChange={onSelect}
        orientation="horizontal"
        className="flex flex-wrap gap-2"
      >
        {values.map((value) => {
          const state = valueState(variants, selection, name, value);
          const checked = value === selected;
          const suffix =
            state === "sold-out" ? ", sold out" : state === "unavailable" ? ", not in this size" : "";
          return (
            <RadioGroupPrimitive.Item
              key={value}
              value={value}
              aria-label={`${value}${suffix}`}
              className={cn(
                "relative inline-flex press items-center justify-center focus-visible:focus-ring",
                isColor
                  ? "size-touch rounded-full"
                  : "h-touch min-w-touch rounded-sm border border-border px-4 text-sm hover:border-border-strong",
                state !== "available" && "text-ink-muted",
              )}
            >
              {checked ? (
                <m.span
                  layoutId={`option-ring-${name}`}
                  transition={transitions.base}
                  aria-hidden="true"
                  className={cn(
                    "absolute inset-0 border-2 border-ink",
                    isColor ? "rounded-full" : "rounded-sm",
                  )}
                />
              ) : null}
              {isColor ? (
                <span
                  aria-hidden="true"
                  className="size-8 rounded-full border border-border-strong"
                  style={{ backgroundColor: swatchColor(toFacetSlug(value)) }}
                />
              ) : (
                <span className="relative">{value}</span>
              )}
              {state !== "available" ? (
                // Sold-out values are struck through, so availability isn't shown by color alone.
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-2 top-1/2 h-px -rotate-45 bg-ink-muted"
                />
              ) : null}
            </RadioGroupPrimitive.Item>
          );
        })}
      </RadioGroupPrimitive.Root>
    </div>
  );
}

function StockLine({ variant }: { variant: CatalogVariant }) {
  const level = stockLevel(variant);
  const Icon = level.kind === "sold-out" ? CircleX : level.kind === "low" ? CircleAlert : Check;
  return (
    <AnimatePresence mode="wait" initial={false}>
      <m.p
        key={`${variant.id}-${level.kind}`}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={transitions.fast}
        className={cn(
          "flex items-center gap-2 text-sm",
          level.kind === "sold-out" ? "text-danger" : level.kind === "low" ? "text-warning" : "text-success",
        )}
      >
        <Icon aria-hidden="true" size={16} strokeWidth={1.5} />
        {stockLabel(level)}
      </m.p>
    </AnimatePresence>
  );
}

function VariantPrice({ variant }: { variant: CatalogVariant }) {
  const onSale = variant.compareAtCents !== null && variant.compareAtCents > variant.priceCents;
  return (
    <AnimatePresence mode="wait" initial={false}>
      <m.p
        key={variant.priceCents}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={transitions.fast}
        className="flex items-baseline gap-3 text-xl tabular"
      >
        <span className={cn(onSale && "text-accent")}>
          {onSale ? <span className="sr-only">Sale price </span> : null}
          {formatMoney(variant.priceCents)}
        </span>
        {onSale && variant.compareAtCents !== null ? (
          <s className="text-base text-ink-muted">
            <span className="sr-only">Was </span>
            {formatMoney(variant.compareAtCents)}
          </s>
        ) : null}
      </m.p>
    </AnimatePresence>
  );
}

export function PurchasePanel({ productId, productName, optionNames, variants }: PurchasePanelProps) {
  const [selection, setSelection] = useState<Selection>(() => initialSelection(variants));
  const [quantity, setQuantity] = useState(1);
  const variant = findVariant(variants, selection) ?? variants[0];

  const actionsRef = useRef<HTMLDivElement>(null);
  const [actionsVisible, setActionsVisible] = useState(true);
  useEffect(() => {
    const element = actionsRef.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => setActionsVisible(entry?.isIntersecting ?? true));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  if (!variant) return null;
  const soldOut = variant.stock <= 0;
  const maxQuantity = Math.max(1, variant.stock);
  const shownQuantity = clampQuantity(quantity, 1, maxQuantity);

  return (
    <div className="flex flex-col gap-6">
      <VariantPrice variant={variant} />

      {optionNames.map((name) => {
        const values = optionValues(variants, name);
        if (values.length < 2) return null;
        return (
          <OptionGroup
            key={name}
            name={name}
            values={values}
            selected={selection[name]}
            variants={variants}
            selection={selection}
            onSelect={(value) => setSelection(selectValue(variants, selection, name, value))}
          />
        );
      })}

      <StockLine variant={variant} />

      {soldOut ? (
        <div className="flex flex-col gap-3">
          <NotifyMeForm key={variant.id} variantId={variant.id} variantTitle={variant.title} />
          <div className="flex items-center gap-1 text-sm text-ink-muted">
            <HeartButton productId={productId} productName={productName} />
            Save it to your wishlist for later
          </div>
        </div>
      ) : (
        <div ref={actionsRef} className="flex flex-col gap-3">
          <div className="flex gap-3">
            <QuantityStepper
              value={shownQuantity}
              onChange={setQuantity}
              min={1}
              max={maxQuantity}
              label={`Quantity of ${productName}`}
            />
            <AddToCartButton
              variantId={variant.id}
              quantity={shownQuantity}
              onAdded={() => setQuantity(1)}
              className="flex-1"
            />
            <HeartButton
              productId={productId}
              productName={productName}
              className="shrink-0 rounded-sm border border-border-strong"
            />
          </div>
        </div>
      )}

      <AnimatePresence>
        {!actionsVisible && !soldOut ? (
          <m.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={transitions.base}
            className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-4 border-t border-border bg-surface px-gutter py-3 lg:hidden"
          >
            <div className="flex min-w-0 flex-1 flex-col">
              <p className="truncate text-sm text-ink">{productName}</p>
              <p className="text-sm text-ink-muted tabular">
                {variant.title} · {formatMoney(variant.priceCents)}
              </p>
            </div>
            <AddToCartButton variantId={variant.id} quantity={shownQuantity} onAdded={() => setQuantity(1)} />
          </m.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
