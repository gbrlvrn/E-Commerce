"use client";

import { Pencil } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

import { adjustStock, setLowStockThreshold } from "../actions";
import type { InventoryRow } from "../queries";
import { AdjustForm } from "./adjust-form";

const name = (row: InventoryRow) => `${row.productName}, ${row.title}`;

/** The stock number; activating it opens the adjust form for that variant. */
export function StockCell({ row, canAdjust }: { row: InventoryRow; canAdjust: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const tone = row.stock === 0 ? "text-danger" : row.stock <= row.lowStockThreshold ? "text-warning" : "";
  const label = row.stock === 0 ? "Out of stock" : row.stock <= row.lowStockThreshold ? "Low" : null;
  const value = (
    <span className={cn("inline-flex items-center gap-2 font-mono tabular", tone)}>
      {row.stock}
      {/* A real space, so the text reads "0 Out of stock" to assistive tech and matches the button's name. */}
      {label ? (
        <>
          {" "}
          <span className="font-sans text-xs">{label}</span>
        </>
      ) : null}
    </span>
  );
  if (!canAdjust) return value;
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          // Starts with exactly what's shown ("0 Out of stock"), so voice control users can say it (WCAG 2.5.3).
          aria-label={`${row.stock}${label ? ` ${label}` : ""}: adjust stock for ${name(row)}`}
          className="inline-flex items-center gap-2 rounded-xs px-1 hover:bg-surface-muted focus-visible:focus-ring"
        >
          {value}
          <Pencil aria-hidden="true" size={12} strokeWidth={1.5} className="text-ink-muted" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-xs">
        <p className="mb-4 text-sm font-medium">{name(row)}</p>
        <AdjustForm
          currentStock={row.stock}
          submitLabel="Save"
          onSubmit={(adjustment) => adjustStock({ variantId: row.id, expectedStock: row.stock, adjustment })}
          onDone={() => {
            setOpen(false);
            toast.success(`Stock updated for ${row.sku}`);
            router.refresh();
          }}
          onCancel={() => setOpen(false)}
        />
      </PopoverContent>
    </Popover>
  );
}

/** The low-stock alert level, edited in place. */
export function ThresholdCell({ row, canAdjust }: { row: InventoryRow; canAdjust: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  if (!canAdjust) return <span className="font-mono tabular">{row.lowStockThreshold}</span>;
  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        setError(null);
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={`${row.lowStockThreshold}: change the low-stock alert for ${name(row)}`}
          className="inline-flex items-center gap-2 rounded-xs px-1 font-mono tabular hover:bg-surface-muted focus-visible:focus-ring"
        >
          {row.lowStockThreshold}
          <Pencil aria-hidden="true" size={12} strokeWidth={1.5} className="text-ink-muted" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-2xs">
        <form
          noValidate
          className="flex flex-col gap-4"
          onSubmit={async (event) => {
            event.preventDefault();
            const threshold = String(new FormData(event.currentTarget).get("threshold") ?? "");
            setPending(true);
            const result = await setLowStockThreshold({ variantId: row.id, threshold });
            setPending(false);
            if (!result.ok) {
              setError(result.fieldErrors?.threshold?.[0] ?? result.error);
              return;
            }
            setOpen(false);
            toast.success(`Low-stock alert for ${row.sku} set to ${result.data.threshold}`);
            router.refresh();
          }}
        >
          <Field
            label="Alert when stock is at or below"
            error={error ?? undefined}
            description={`${name(row)}. Shows on the dashboard and the low-stock filter.`}
          >
            {(props) => (
              <Input
                {...props}
                name="threshold"
                inputMode="numeric"
                autoComplete="off"
                defaultValue={row.lowStockThreshold}
              />
            )}
          </Field>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" loading={pending}>
              Save
            </Button>
          </div>
        </form>
      </PopoverContent>
    </Popover>
  );
}
