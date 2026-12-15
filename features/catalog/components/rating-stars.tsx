import { Star } from "lucide-react";

import { cn } from "@/lib/utils";

interface RatingStarsProps {
  /** 0–5, may be fractional. */
  value: number;
  size?: 12 | 16 | 20;
  className?: string;
}

/**
 * Five stars filled to the rating, clipped for fractions (4.3 fills 30% of the
 * fifth star). Decorative: always pair it with the number as text.
 */
export function RatingStars({ value, size = 16, className }: RatingStarsProps) {
  return (
    <span aria-hidden="true" className={cn("inline-flex items-center", className)}>
      {[0, 1, 2, 3, 4].map((index) => {
        const fill = Math.min(Math.max(value - index, 0), 1);
        return (
          <span key={index} className="relative inline-flex" style={{ width: size, height: size }}>
            <Star size={size} strokeWidth={1.5} className="absolute inset-0 text-border-strong" />
            <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
              <Star size={size} strokeWidth={1.5} className="fill-ink text-ink" />
            </span>
          </span>
        );
      })}
    </span>
  );
}

export function formatRating(value: number): string {
  return value.toFixed(1);
}
