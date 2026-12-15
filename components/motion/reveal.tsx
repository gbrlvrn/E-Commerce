"use client";

import { m } from "motion/react";
import type { ReactNode } from "react";

import { transitions } from "@/lib/motion";

/**
 * Fades a section up 16px the first time 20% of it is on screen. Use below the
 * fold only. Under reduced motion MotionConfig drops the movement and keeps
 * the fade.
 */
export function Reveal({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <m.div
      className={className}
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={transitions.slow}
    >
      {children}
    </m.div>
  );
}
