"use client";

import { Check, Minus } from "lucide-react";
import {
  Checkbox as CheckboxPrimitive,
  RadioGroup as RadioGroupPrimitive,
  Switch as SwitchPrimitive,
} from "radix-ui";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

const boxClasses = cn(
  "peer relative inline-flex size-[20px] shrink-0 items-center justify-center border border-control bg-surface",
  "transition-[background-color,border-color,box-shadow] duration-150 ease-out",
  "hover:border-ink-muted focus-visible:focus-ring",
  "disabled:cursor-not-allowed disabled:opacity-50",
  "aria-invalid:border-danger",
  /* Enlarge the hit area to 44px without changing the visual size. */
  "before:absolute before:-inset-3 before:content-['']",
);

export function Checkbox({ className, ...props }: ComponentProps<typeof CheckboxPrimitive.Root>) {
  return (
    <CheckboxPrimitive.Root
      className={cn(
        boxClasses,
        "rounded-xs data-[state=checked]:border-ink data-[state=checked]:bg-ink data-[state=checked]:text-surface",
        "data-[state=indeterminate]:border-ink data-[state=indeterminate]:bg-ink data-[state=indeterminate]:text-surface",
        className,
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator className="flex items-center justify-center">
        {props.checked === "indeterminate" ? (
          <Minus size={14} strokeWidth={2} aria-hidden="true" />
        ) : (
          <Check size={14} strokeWidth={2} aria-hidden="true" />
        )}
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  );
}

export function RadioGroup({ className, ...props }: ComponentProps<typeof RadioGroupPrimitive.Root>) {
  return <RadioGroupPrimitive.Root className={cn("grid gap-3", className)} {...props} />;
}

export function RadioGroupItem({ className, ...props }: ComponentProps<typeof RadioGroupPrimitive.Item>) {
  return (
    <RadioGroupPrimitive.Item
      className={cn(boxClasses, "rounded-full data-[state=checked]:border-ink", className)}
      {...props}
    >
      <RadioGroupPrimitive.Indicator className="size-2 rounded-full bg-ink" />
    </RadioGroupPrimitive.Item>
  );
}

export function Switch({ className, ...props }: ComponentProps<typeof SwitchPrimitive.Root>) {
  return (
    <SwitchPrimitive.Root
      className={cn(
        "peer relative inline-flex h-6 w-[40px] shrink-0 cursor-pointer items-center rounded-full border border-control bg-surface-muted p-px",
        "transition-colors duration-150 ease-out focus-visible:focus-ring",
        "data-[state=checked]:border-accent data-[state=checked]:bg-accent",
        "disabled:cursor-not-allowed disabled:opacity-50",
        "before:absolute before:-inset-x-1 before:-inset-y-3 before:content-['']",
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        className={cn(
          "pointer-events-none block size-[18px] rounded-full bg-surface ring-1 ring-control",
          "transition-transform duration-150 ease-out",
          "data-[state=checked]:translate-x-[18px] data-[state=checked]:ring-accent",
        )}
      />
    </SwitchPrimitive.Root>
  );
}
