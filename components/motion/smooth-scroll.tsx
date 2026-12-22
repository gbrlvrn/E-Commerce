"use client";

import "lenis/dist/lenis.css";

import { ReactLenis } from "lenis/react";
import type { ReactNode } from "react";

import { useMediaQuery, usePrefersReducedMotion } from "@/lib/hooks/use-media-query";

/**
 * Lenis smooth scrolling for the storefront only. It is not mounted when the
 * visitor prefers reduced motion, or on touch devices where native momentum
 * scrolling already feels right.
 */
export function SmoothScroll({ children }: { children: ReactNode }) {
  const reducedMotion = usePrefersReducedMotion();
  const touchInput = useMediaQuery("(pointer: coarse)", true);

  return (
    <>
      {reducedMotion || touchInput ? null : (
        <ReactLenis root options={{ lerp: 0.12, anchors: true, syncTouch: false }} />
      )}
      {children}
    </>
  );
}
