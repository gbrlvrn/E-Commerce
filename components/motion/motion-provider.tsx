"use client";

import { LazyMotion, MotionConfig } from "motion/react";
import type { ReactNode } from "react";

const loadFeatures = () => import("./features").then((mod) => mod.default);

/**
 * - LazyMotion with `strict` forces the lightweight `m.*` components, so the
 *   full `motion.*` bundle can't sneak in.
 * - reducedMotion="user" drops transform and layout animations when the
 *   visitor prefers reduced motion; opacity fades still run.
 */
export function MotionProvider({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={loadFeatures} strict>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </LazyMotion>
  );
}
