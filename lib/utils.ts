import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

/**
 * tailwind-merge needs to know our custom scale names, otherwise it can't
 * tell that `text-md` (size) and `text-ink` (color) don't conflict.
 */
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      color: [
        "bg",
        "surface",
        "surface-muted",
        "border",
        "border-strong",
        "control",
        "ink",
        "ink-muted",
        "ink-subtle",
        "accent",
        "accent-hover",
        "accent-fg",
        "accent-soft",
        "success",
        "success-soft",
        "warning",
        "warning-soft",
        "danger",
        "danger-soft",
        "info",
        "info-soft",
        "scrim",
      ],
      text: ["xs", "sm", "base", "md", "lg", "xl", "2xl", "3xl", "4xl", "5xl"],
      spacing: ["0", "px", "1", "2", "3", "4", "6", "8", "12", "16", "24", "32", "touch", "gutter", "header"],
      radius: ["xs", "sm", "md", "lg", "full"],
      shadow: ["float"],
      font: ["display", "sans", "mono"],
      tracking: ["display"],
      ease: ["out", "in-out"],
    },
  },
});

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
