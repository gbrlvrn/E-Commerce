"use client";

import { Minus, Plus } from "lucide-react";
import { AnimatePresence, m } from "motion/react";
import { useId, useState } from "react";

import { transitions } from "@/lib/motion";
import { cn } from "@/lib/utils";

interface QuantityStepperProps {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  /** Usually the available stock. The stepper clamps to it. */
  max: number;
  /** Accessible name, e.g. "Quantity for Ash glaze mug". */
  label: string;
  size?: "sm" | "md";
  disabled?: boolean;
  className?: string;
}

export function clampQuantity(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(Math.max(Math.trunc(value), min), Math.max(min, max));
}

/**
 * A spinbutton with − and + buttons. The number slides in the direction of
 * the change. Arrow keys, Home and End work on the focused number.
 */
export function QuantityStepper({
  value,
  onChange,
  min = 1,
  max,
  label,
  size = "md",
  disabled = false,
  className,
}: QuantityStepperProps) {
  const id = useId();
  // Track the previous value in state (not a ref) so the slide direction is
  // derived during render the way React recommends.
  const [previous, setPrevious] = useState(value);
  const [direction, setDirection] = useState(1);
  if (value !== previous) {
    setDirection(value > previous ? 1 : -1);
    setPrevious(value);
  }

  const set = (next: number) => {
    const clamped = clampQuantity(next, min, max);
    if (clamped !== value) onChange(clamped);
  };

  const buttonClasses = cn(
    "inline-flex press items-center justify-center text-ink hover:bg-surface-muted focus-visible:focus-ring",
    "disabled:cursor-not-allowed disabled:text-ink-subtle disabled:hover:bg-transparent",
    size === "md" ? "size-touch" : "size-8",
  );

  return (
    <div
      className={cn(
        "inline-flex items-center rounded-sm border border-control bg-surface",
        disabled && "opacity-50",
        className,
      )}
    >
      <button
        type="button"
        className={cn(buttonClasses, "rounded-l-sm")}
        onClick={() => set(value - 1)}
        disabled={disabled || value <= min}
        aria-label="Decrease quantity"
        aria-controls={id}
      >
        <Minus aria-hidden="true" size={16} strokeWidth={1.5} />
      </button>
      <div
        id={id}
        role="spinbutton"
        tabIndex={disabled ? -1 : 0}
        aria-label={label}
        aria-valuenow={value}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-disabled={disabled || undefined}
        onKeyDown={(event) => {
          const keys: Record<string, number> = {
            ArrowUp: value + 1,
            ArrowRight: value + 1,
            ArrowDown: value - 1,
            ArrowLeft: value - 1,
            Home: min,
            End: max,
          };
          const next = keys[event.key];
          if (next !== undefined) {
            event.preventDefault();
            set(next);
          }
        }}
        className={cn(
          "relative flex h-full items-center justify-center overflow-hidden rounded-xs text-sm font-medium tabular focus-visible:focus-ring",
          size === "md" ? "w-12" : "w-8",
        )}
      >
        <AnimatePresence initial={false} mode="popLayout" custom={direction}>
          <m.span
            key={value}
            custom={direction}
            variants={{
              enter: (dir: number) => ({ y: dir * 12, opacity: 0 }),
              center: { y: 0, opacity: 1 },
              exit: (dir: number) => ({ y: dir * -12, opacity: 0 }),
            }}
            initial="enter"
            animate="center"
            exit="exit"
            transition={transitions.fast}
          >
            {value}
          </m.span>
        </AnimatePresence>
      </div>
      <button
        type="button"
        className={cn(buttonClasses, "rounded-r-sm")}
        onClick={() => set(value + 1)}
        disabled={disabled || value >= max}
        aria-label="Increase quantity"
        aria-controls={id}
      >
        <Plus aria-hidden="true" size={16} strokeWidth={1.5} />
      </button>
    </div>
  );
}
