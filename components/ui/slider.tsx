"use client";

import { Slider as SliderPrimitive } from "radix-ui";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

interface SliderProps extends ComponentProps<typeof SliderPrimitive.Root> {
  /** Accessible names for each thumb, e.g. ["Minimum price", "Maximum price"]. */
  thumbLabels: string[];
  /** Spoken value for a thumb, e.g. "₱1,200". */
  formatValue?: (value: number) => string;
}

/**
 * Range slider. Arrow keys move by `step`, Page Up/Down by 10 steps, Home/End
 * jump to the ends. The track is 4px but each thumb has a 48px hit area.
 */
export function Slider({ className, thumbLabels, formatValue, value, defaultValue, ...props }: SliderProps) {
  const values = value ?? defaultValue ?? [];
  return (
    <SliderPrimitive.Root
      value={value}
      defaultValue={defaultValue}
      className={cn(
        "relative flex h-touch w-full touch-none items-center select-none data-[disabled]:opacity-50",
        className,
      )}
      {...props}
    >
      <SliderPrimitive.Track className="relative h-1 w-full grow overflow-hidden rounded-full bg-border">
        <SliderPrimitive.Range className="absolute h-full bg-ink" />
      </SliderPrimitive.Track>
      {values.map((thumbValue, index) => (
        <SliderPrimitive.Thumb
          key={thumbLabels[index] ?? index}
          aria-label={thumbLabels[index]}
          aria-valuetext={formatValue ? formatValue(thumbValue) : undefined}
          className={cn(
            "relative block size-4 rounded-full border-2 border-ink bg-surface transition-transform duration-[var(--dur-fast)]",
            "before:absolute before:-inset-4 before:content-['']",
            "hover:scale-110 focus-visible:focus-ring active:scale-110",
          )}
        />
      ))}
    </SliderPrimitive.Root>
  );
}
