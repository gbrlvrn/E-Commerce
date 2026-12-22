import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

import { Spinner } from "./spinner";

export const buttonVariants = cva(
  [
    "relative inline-flex max-w-full shrink-0 press items-center justify-center gap-2 text-center whitespace-normal",
    "rounded-md font-medium select-none",
    "disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:cursor-not-allowed aria-disabled:opacity-50",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0",
  ],
  {
    variants: {
      variant: {
        /** Default action. Ink on the storefront, quiet and confident. */
        primary: "bg-ink text-surface hover:bg-ink/85",
        /** The one key action per view: Add to cart, Checkout, Save. */
        accent: "bg-accent text-accent-fg hover:bg-accent-hover",
        secondary:
          "border border-border-strong bg-surface text-ink hover:border-control hover:bg-surface-muted",
        ghost: "text-ink hover:bg-surface-muted",
        danger: "bg-danger text-surface hover:bg-danger/90",
        link: "h-auto rounded-xs px-0 text-ink underline decoration-border-strong underline-offset-4 hover:decoration-ink",
      },
      size: {
        sm: "min-h-touch px-3 py-2 text-sm",
        md: "min-h-touch px-4 py-2 text-sm",
        lg: "min-h-12 px-6 py-3 text-base",
        icon: "size-touch",
        "icon-sm": "size-touch",
      },
    },
    compoundVariants: [{ variant: "link", className: "h-auto px-0" }],
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export interface ButtonProps extends ComponentProps<"button">, VariantProps<typeof buttonVariants> {
  /** Render the child element (e.g. a Link) with button styles. */
  asChild?: boolean;
  /** Shows a spinner, sets aria-busy and blocks repeat clicks. Width stays the same. */
  loading?: boolean;
}

export function Button({
  className,
  variant,
  size,
  asChild = false,
  loading = false,
  disabled,
  children,
  type,
  ...props
}: ButtonProps) {
  const classes = cn(
    buttonVariants({ variant, size }),
    // Loading is "working", not "unavailable": keep full color while clicks are blocked.
    loading && "disabled:cursor-wait disabled:opacity-100",
    className,
  );

  if (asChild) {
    return (
      <Slot.Root className={classes} {...props}>
        {children}
      </Slot.Root>
    );
  }

  return (
    <button
      type={type ?? "button"}
      className={classes}
      disabled={disabled ?? loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? (
        <>
          <span className="invisible inline-flex items-center gap-2">{children}</span>
          <span className="absolute inset-0 inline-flex items-center justify-center">
            <Spinner />
          </span>
        </>
      ) : (
        children
      )}
    </button>
  );
}
