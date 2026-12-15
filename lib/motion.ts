import type { Transition } from "motion/react";

/** Motion tokens mirrored from the CSS variables in app/globals.css. */
export const ease = {
  out: [0.22, 1, 0.36, 1],
  inOut: [0.65, 0, 0.35, 1],
} as const;

export const duration = {
  fast: 0.15,
  base: 0.25,
  slow: 0.45,
} as const;

export const transitions = {
  fast: { duration: duration.fast, ease: ease.out },
  base: { duration: duration.base, ease: ease.out },
  slow: { duration: duration.slow, ease: ease.out },
  move: { duration: duration.slow, ease: ease.inOut },
  /** Small bouncy confirmation, e.g. the cart count bump. */
  bump: { type: "spring", stiffness: 600, damping: 18, mass: 0.6 },
} satisfies Record<string, Transition>;
