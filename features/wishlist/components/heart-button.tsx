"use client";

import { Heart } from "lucide-react";
import { m, useReducedMotion } from "motion/react";

import { transitions } from "@/lib/motion";
import { cn } from "@/lib/utils";

import { useWishlistStore } from "../store";
import { useWishlistToggle } from "../use-wishlist";

/** The save-for-later heart: a toggle button that fills and springs when pressed. */
export function HeartButton({
  productId,
  productName,
  className,
  size = 20,
}: {
  productId: string;
  productName: string;
  className?: string;
  size?: number;
}) {
  const saved = useWishlistStore((state) => state.ids.includes(productId));
  const loading = useWishlistStore((state) => state.mode === "loading");
  const toggle = useWishlistToggle();
  const reduceMotion = useReducedMotion();

  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={`Save ${productName} to your wishlist`}
      // Until the list loads, the press would act on an unknown state.
      aria-disabled={loading || undefined}
      onClick={() => {
        if (!loading) void toggle(productId, productName, !saved);
      }}
      className={cn(
        "inline-flex size-touch items-center justify-center rounded-full text-ink transition-colors duration-150 focus-visible:focus-ring aria-disabled:cursor-wait",
        className,
      )}
    >
      <m.span
        key={saved ? "saved" : "empty"}
        initial={reduceMotion || !saved ? false : { scale: 0.7 }}
        animate={{ scale: 1 }}
        transition={transitions.bump}
        className="inline-flex"
      >
        <Heart
          aria-hidden="true"
          size={size}
          strokeWidth={1.5}
          className={cn(saved ? "fill-ink" : "fill-transparent")}
        />
      </m.span>
    </button>
  );
}
