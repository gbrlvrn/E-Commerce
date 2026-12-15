"use client";

import { Check } from "lucide-react";
import { AnimatePresence, m } from "motion/react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { transitions } from "@/lib/motion";
import { cn } from "@/lib/utils";

import { useCartActions } from "../use-cart";

type Phase = "idle" | "adding" | "added";

interface AddToCartButtonProps {
  variantId: string;
  quantity: number;
  onAdded?: () => void;
  className?: string;
}

/**
 * Spinner while the server adds the line, then "Added" for a moment. The
 * width never changes between states, so nothing next to it shifts.
 */
export function AddToCartButton({ variantId, quantity, onAdded, className }: AddToCartButtonProps) {
  const { add } = useCartActions();
  const [phase, setPhase] = useState<Phase>("idle");

  useEffect(() => {
    if (phase !== "added") return;
    const timer = window.setTimeout(() => setPhase("idle"), 1600);
    return () => window.clearTimeout(timer);
  }, [phase]);

  const onClick = async () => {
    if (phase === "adding") return;
    setPhase("adding");
    const ok = await add(variantId, quantity);
    setPhase(ok ? "added" : "idle");
    if (ok) onAdded?.();
  };

  return (
    <Button
      type="button"
      variant="accent"
      size="lg"
      onClick={() => void onClick()}
      aria-busy={phase === "adding" || undefined}
      className={cn("relative overflow-hidden", className)}
    >
      {/* Sizes the button to its longest label. */}
      <span aria-hidden="true" className="invisible">
        Add to cart
      </span>
      <AnimatePresence mode="popLayout" initial={false}>
        <m.span
          key={phase}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          transition={transitions.fast}
          className="absolute inset-0 flex items-center justify-center gap-2"
        >
          {phase === "adding" ? (
            <>
              <Spinner />
              <span className="sr-only">Adding to cart</span>
            </>
          ) : phase === "added" ? (
            <>
              <Check aria-hidden="true" size={16} strokeWidth={2} /> Added
            </>
          ) : (
            "Add to cart"
          )}
        </m.span>
      </AnimatePresence>
    </Button>
  );
}
