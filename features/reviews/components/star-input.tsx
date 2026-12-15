"use client";

import { Star } from "lucide-react";
import { type Ref, useId, useState } from "react";

import { cn } from "@/lib/utils";

const words = ["Poor", "Fair", "Good", "Very good", "Excellent"] as const;

interface StarInputProps {
  value: number | undefined;
  onChange: (value: number) => void;
  onBlur: () => void;
  name: string;
  invalid?: boolean;
  describedBy?: string;
  labelledBy: string;
  /** Receives the focus target (the chosen star, or the first) so form errors can focus it. */
  inputRef?: Ref<HTMLInputElement>;
}

/**
 * 1–5 stars built on native radio inputs: arrow keys move between them, the
 * group is one tab stop, and each star has a spoken label.
 */
export function StarInput({
  value,
  onChange,
  onBlur,
  name,
  invalid,
  describedBy,
  labelledBy,
  inputRef,
}: StarInputProps) {
  const [hover, setHover] = useState<number | null>(null);
  const id = useId();
  const shown = hover ?? value ?? 0;

  return (
    <div className="flex flex-wrap items-center gap-3">
      <div
        role="radiogroup"
        aria-labelledby={labelledBy}
        aria-describedby={describedBy}
        aria-invalid={invalid || undefined}
        className="flex"
        onMouseLeave={() => setHover(null)}
      >
        {words.map((word, index) => {
          const stars = index + 1;
          const inputId = `${id}-${stars}`;
          return (
            <span key={stars}>
              <input
                type="radio"
                id={inputId}
                ref={(value ?? 1) === stars ? inputRef : undefined}
                name={name}
                value={stars}
                checked={value === stars}
                onChange={() => onChange(stars)}
                // Validating an untouched group on blur would show an error that pushes
                // the submit button away mid-click; an empty rating is caught on submit.
                onBlur={value === undefined ? undefined : onBlur}
                className="peer sr-only"
              />
              <label
                htmlFor={inputId}
                onMouseEnter={() => setHover(stars)}
                className="inline-flex size-touch cursor-pointer items-center justify-center rounded-sm text-ink peer-focus-visible:focus-ring"
              >
                <Star
                  aria-hidden="true"
                  size={28}
                  strokeWidth={1.5}
                  className={cn(
                    "transition-[fill,color,scale] duration-150 motion-reduce:transition-none",
                    stars <= shown ? "fill-current text-ink" : "text-border-strong",
                    hover === stars && "scale-110",
                  )}
                />
                <span className="sr-only">
                  {stars} {stars === 1 ? "star" : "stars"}, {word}
                </span>
              </label>
            </span>
          );
        })}
      </div>
      <span className="min-w-[80px] text-sm text-ink-muted" aria-hidden="true">
        {shown > 0 ? words[shown - 1] : ""}
      </span>
    </div>
  );
}
