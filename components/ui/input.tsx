import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

export const fieldControlClasses = cn(
  "w-full rounded-sm border border-control bg-surface text-base text-ink md:text-sm",
  "transition-[border-color,box-shadow] duration-150 ease-out",
  "hover:border-ink-muted",
  "focus-visible:border-accent focus-visible:focus-ring",
  "disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-ink-muted",
  "aria-invalid:border-danger aria-invalid:focus-visible:border-danger",
);

export function Input({ className, type = "text", ...props }: ComponentProps<"input">) {
  return (
    <input
      type={type}
      className={cn(
        fieldControlClasses,
        "h-touch px-3",
        "file:mr-3 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-ink",
        className,
      )}
      {...props}
    />
  );
}

export function Textarea({ className, rows = 4, ...props }: ComponentProps<"textarea">) {
  return (
    <textarea rows={rows} className={cn(fieldControlClasses, "min-h-24 px-3 py-2", className)} {...props} />
  );
}
