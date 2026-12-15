"use client";

import { useId, useState } from "react";

import { Checkbox, Switch } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";

import type { FacetValue, Facets } from "../../listing";
import { withFilters } from "../../params";
import { swatchColor } from "../../swatches";
import { useShopState } from "./shop-state";

/** Slider steps in whole pesos. */
const PRICE_STEP_CENTS = 10_000;

function FilterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  const id = useId();
  return (
    <fieldset className="flex flex-col gap-3 border-t border-border pt-4" aria-labelledby={id}>
      <legend id={id} className="float-left mb-1 w-full text-sm font-medium text-ink">
        {title}
      </legend>
      {children}
    </fieldset>
  );
}

function FacetOption({
  value,
  checked,
  onToggle,
  swatch,
}: {
  value: FacetValue;
  checked: boolean;
  onToggle: (checked: boolean) => void;
  swatch?: string;
}) {
  const id = useId();
  const disabled = value.count === 0 && !checked;
  return (
    <div className={cn("flex min-h-touch items-center gap-3", disabled && "opacity-50")}>
      <Checkbox
        id={id}
        checked={checked}
        disabled={disabled}
        onCheckedChange={(state) => onToggle(state === true)}
      />
      <Label htmlFor={id} className="flex flex-1 cursor-pointer items-center gap-2 text-sm font-normal">
        {swatch ? (
          <span
            aria-hidden="true"
            className="size-4 rounded-full border border-border-strong"
            style={{ backgroundColor: swatch }}
          />
        ) : null}
        <span className="flex-1">{value.label}</span>
        <span className="text-xs text-ink-muted tabular">
          {value.count}
          <span className="sr-only"> products</span>
        </span>
      </Label>
    </div>
  );
}

function toggle(list: string[], slug: string, on: boolean): string[] {
  return on ? [...new Set([...list, slug])] : list.filter((entry) => entry !== slug);
}

function PriceFilter({ bounds }: { bounds: Facets["price"] }) {
  const { query, navigate } = useShopState();
  const floor = Math.floor(bounds.min / PRICE_STEP_CENTS) * PRICE_STEP_CENTS;
  const ceiling = Math.ceil(bounds.max / PRICE_STEP_CENTS) * PRICE_STEP_CENTS;
  const committed: [number, number] = [query.minPriceCents ?? floor, query.maxPriceCents ?? ceiling];
  // Local value while dragging; the URL only changes when the thumb is released.
  const [dragging, setDragging] = useState<number[] | null>(null);
  const shown = dragging ?? committed;

  if (ceiling <= floor) return null;

  return (
    <FilterGroup title="Price">
      <Slider
        min={floor}
        max={ceiling}
        step={PRICE_STEP_CENTS}
        minStepsBetweenThumbs={1}
        value={shown}
        thumbLabels={["Minimum price", "Maximum price"]}
        formatValue={formatMoney}
        onValueChange={setDragging}
        onValueCommit={([low = floor, high = ceiling]) => {
          setDragging(null);
          navigate(
            withFilters(query, {
              minPriceCents: low <= floor ? null : low,
              maxPriceCents: high >= ceiling ? null : high,
            }),
          );
        }}
      />
      <p className="flex justify-between text-sm text-ink-muted tabular" aria-hidden="true">
        <span>{formatMoney(shown[0] ?? floor)}</span>
        <span>{formatMoney(shown[1] ?? ceiling)}</span>
      </p>
    </FilterGroup>
  );
}

export function FilterPanel({ facets }: { facets: Facets }) {
  const { query, navigate } = useShopState();
  const stockId = useId();

  return (
    <div className="flex flex-col gap-6">
      {facets.colors.length > 0 ? (
        <FilterGroup title="Color">
          <div className="flex flex-col">
            {facets.colors.map((value) => (
              <FacetOption
                key={value.slug}
                value={value}
                swatch={swatchColor(value.slug)}
                checked={query.colors.includes(value.slug)}
                onToggle={(on) =>
                  navigate(withFilters(query, { colors: toggle(query.colors, value.slug, on) }))
                }
              />
            ))}
          </div>
        </FilterGroup>
      ) : null}

      {facets.materials.length > 1 ? (
        <FilterGroup title="Material">
          <div className="flex flex-col">
            {facets.materials.map((value) => (
              <FacetOption
                key={value.slug}
                value={value}
                checked={query.materials.includes(value.slug)}
                onToggle={(on) =>
                  navigate(withFilters(query, { materials: toggle(query.materials, value.slug, on) }))
                }
              />
            ))}
          </div>
        </FilterGroup>
      ) : null}

      <PriceFilter bounds={facets.price} />

      <FilterGroup title="Availability">
        <div className="flex min-h-touch items-center justify-between gap-4">
          <Label htmlFor={stockId} className="cursor-pointer text-sm font-normal">
            In stock only
            <span className="ml-2 text-xs text-ink-muted tabular">{facets.inStockCount}</span>
          </Label>
          <Switch
            id={stockId}
            checked={query.inStock}
            onCheckedChange={(on) => navigate(withFilters(query, { inStock: on }))}
          />
        </div>
      </FilterGroup>
    </div>
  );
}
