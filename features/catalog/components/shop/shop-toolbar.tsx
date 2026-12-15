"use client";

import { SlidersHorizontal, X } from "lucide-react";
import { AnimatePresence, m } from "motion/react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatMoney } from "@/lib/money";
import { transitions } from "@/lib/motion";

import type { Facets } from "../../listing";
import {
  defaultShopQuery,
  hasActiveFilters,
  type ShopQuery,
  type Sort,
  sortLabels,
  sorts,
  withFilters,
} from "../../params";
import { FilterPanel } from "./filter-panel";
import { useShopState } from "./shop-state";

interface Chip {
  key: string;
  label: string;
  remove: (query: ShopQuery) => ShopQuery;
}

function activeChips(query: ShopQuery, facets: Facets): Chip[] {
  const label = (values: Facets["colors"], slug: string) =>
    values.find((value) => value.slug === slug)?.label ?? slug;
  const chips: Chip[] = [
    ...query.colors.map((slug) => ({
      key: `color:${slug}`,
      label: label(facets.colors, slug),
      remove: (q: ShopQuery) => withFilters(q, { colors: q.colors.filter((c) => c !== slug) }),
    })),
    ...query.materials.map((slug) => ({
      key: `material:${slug}`,
      label: label(facets.materials, slug),
      remove: (q: ShopQuery) => withFilters(q, { materials: q.materials.filter((c) => c !== slug) }),
    })),
  ];
  if (query.minPriceCents !== null || query.maxPriceCents !== null) {
    const low = query.minPriceCents === null ? null : formatMoney(query.minPriceCents);
    const high = query.maxPriceCents === null ? null : formatMoney(query.maxPriceCents);
    chips.push({
      key: "price",
      label: low && high ? `${low} to ${high}` : low ? `${low} and up` : `Up to ${high}`,
      remove: (q) => withFilters(q, { minPriceCents: null, maxPriceCents: null }),
    });
  }
  if (query.inStock) {
    chips.push({ key: "stock", label: "In stock", remove: (q) => withFilters(q, { inStock: false }) });
  }
  return chips;
}

export function ActiveFilters({ facets }: { facets: Facets }) {
  const { query, navigate } = useShopState();
  const chips = activeChips(query, facets);
  if (chips.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-2" aria-label="Active filters" role="group">
      <AnimatePresence initial={false} mode="popLayout">
        {chips.map((chip) => (
          <m.button
            key={chip.key}
            layout
            type="button"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={transitions.fast}
            onClick={() => navigate(chip.remove(query))}
            className="inline-flex h-8 press items-center gap-1 rounded-sm bg-accent-soft pr-2 pl-3 text-sm text-ink hover:bg-accent-soft/70 focus-visible:focus-ring"
          >
            {chip.label}
            <X aria-hidden="true" size={16} strokeWidth={1.5} />
            <span className="sr-only">, remove filter</span>
          </m.button>
        ))}
      </AnimatePresence>
      <Button
        variant="link"
        size="sm"
        onClick={() => navigate({ ...defaultShopQuery, sort: query.sort })}
        className="ml-1 text-sm"
      >
        Clear all
      </Button>
    </div>
  );
}

function SortSelect() {
  const { query, navigate } = useShopState();
  return (
    <Select
      value={query.sort}
      onValueChange={(value) => navigate(withFilters(query, { sort: value as Sort }))}
    >
      <SelectTrigger aria-label="Sort products" className="w-[208px]">
        <span className="text-ink-muted">Sort:</span> <SelectValue />
      </SelectTrigger>
      <SelectContent align="end">
        {sorts.map((sort) => (
          <SelectItem key={sort} value={sort}>
            {sortLabels[sort]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function MobileFilters({ facets, total }: { facets: Facets; total: number }) {
  const { query } = useShopState();
  const [open, setOpen] = useState(false);
  const count =
    query.colors.length +
    query.materials.length +
    (query.minPriceCents !== null || query.maxPriceCents !== null ? 1 : 0) +
    (query.inStock ? 1 : 0);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="secondary" className="lg:hidden">
          <SlidersHorizontal aria-hidden="true" size={16} strokeWidth={1.5} />
          Filters
          {count > 0 ? <span className="tabular">({count})</span> : null}
        </Button>
      </SheetTrigger>
      <SheetContent
        side="bottom"
        title="Filters"
        footer={
          <Button className="w-full" size="lg" onClick={() => setOpen(false)}>
            Show {total} {total === 1 ? "product" : "products"}
          </Button>
        }
      >
        <div className="px-6 pb-6">
          <FilterPanel facets={facets} />
        </div>
      </SheetContent>
    </Sheet>
  );
}

export function ShopToolbar({ facets, total }: { facets: Facets; total: number }) {
  const { query, isPending } = useShopState();
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-ink-muted" role="status" aria-live="polite" aria-busy={isPending}>
          {total} {total === 1 ? "product" : "products"}
          {hasActiveFilters(query) ? " match your filters" : ""}
        </p>
        <div className="flex items-center gap-2">
          <MobileFilters facets={facets} total={total} />
          <SortSelect />
        </div>
      </div>
      <ActiveFilters facets={facets} />
    </div>
  );
}
