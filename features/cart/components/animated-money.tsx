"use client";

import { animate, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";

import { formatMoney } from "@/lib/money";
import { duration, ease } from "@/lib/motion";

/**
 * A money figure that counts to its new value when it changes. Screen readers
 * get the final value only (the counting text is hidden from them).
 */
export function AnimatedMoney({ cents, className }: { cents: number; className?: string }) {
  const reduceMotion = useReducedMotion();
  const [shown, setShown] = useState(cents);
  const from = useRef(cents);

  useEffect(() => {
    if (reduceMotion) {
      from.current = cents;
      return;
    }
    const controls = animate(from.current, cents, {
      duration: duration.slow,
      ease: ease.out,
      onUpdate: (value) => setShown(Math.round(value)),
    });
    from.current = cents;
    return () => controls.stop();
  }, [cents, reduceMotion]);

  return (
    <span className={className}>
      <span aria-hidden="true" className="tabular">
        {formatMoney(reduceMotion ? cents : shown)}
      </span>
      <span className="sr-only">{formatMoney(cents)}</span>
    </span>
  );
}
