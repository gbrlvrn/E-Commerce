import { cn } from "@/lib/utils";

interface SpinnerProps {
  className?: string;
  /** Pixel size. Defaults to 16. */
  size?: 16 | 20 | 24;
  /** Announced to screen readers. Omit when a parent already announces the busy state. */
  label?: string;
}

export function Spinner({ className, size = 16, label }: SpinnerProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      role={label ? "status" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cn("shrink-0 animate-spin", className)}
    >
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="2.5" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}
