import { Check, CircleSlash } from "lucide-react";

import { cn } from "@/lib/utils";

import { orderDateTime } from "../format";
import type { OrderStatus } from "../../orders/status";
import type { OrderProgress } from "../timeline";

const endedLabels: Record<"CANCELLED" | "REFUNDED", string> = {
  CANCELLED: "This order was cancelled",
  REFUNDED: "This order was refunded",
};

const endedAfterLabels = {
  placed: "before payment went through",
  paid: "after payment, before it was packed",
  packed: "after it was packed",
  shipped: "after it shipped",
  delivered: "after it was delivered",
} as const;

/**
 * Five steps from placed to delivered. On small screens it stacks vertically
 * so labels and dates never squeeze; from md up it runs left to right.
 */
export function OrderProgressBar({ progress, status }: { progress: OrderProgress; status: OrderStatus }) {
  if (!progress.steps) {
    const ended = status === "REFUNDED" ? "REFUNDED" : "CANCELLED";
    return (
      <div className="flex items-start gap-3 rounded-md border border-border bg-surface-muted p-4">
        <CircleSlash
          aria-hidden="true"
          size={20}
          strokeWidth={1.5}
          className="mt-px shrink-0 text-ink-muted"
        />
        <p>
          {endedLabels[ended]}
          {progress.endedAfter ? ` ${endedAfterLabels[progress.endedAfter]}.` : "."}{" "}
          {ended === "REFUNDED" || progress.endedAfter !== "placed"
            ? "Refunds reach your card in 5 to 10 banking days."
            : "You weren’t charged."}
        </p>
      </div>
    );
  }

  const { steps } = progress;
  const current = steps.find((step) => step.state === "current");
  return (
    <div>
      <p className="sr-only">Order progress: {current?.label ?? "Placed"}.</p>
      <ol className="grid gap-0 md:grid-cols-5" aria-hidden="true">
        {steps.map((step, index) => (
          <li key={step.key} className="relative flex gap-3 pb-6 last:pb-0 md:flex-col md:gap-2 md:pb-0">
            {index < steps.length - 1 ? (
              <span
                className={cn(
                  // Centred on the 24px markers: 12px in, pulled back by half its own width.
                  "absolute top-6 bottom-0 left-3 w-px -translate-x-1/2 md:top-3 md:right-0 md:bottom-auto md:left-6 md:h-px md:w-auto md:translate-x-0 md:-translate-y-1/2",
                  step.state === "done" ? "bg-ink" : "bg-border",
                )}
              />
            ) : null}
            <span
              className={cn(
                "relative z-10 inline-flex size-6 shrink-0 items-center justify-center rounded-full border",
                step.state === "done" && "border-ink bg-ink text-surface",
                step.state === "current" && "border-ink bg-surface text-ink",
                step.state === "upcoming" && "border-border bg-surface text-ink-subtle",
              )}
            >
              {step.state === "done" ? (
                <Check size={14} strokeWidth={2} />
              ) : (
                <span
                  className={cn("size-2 rounded-full", step.state === "current" ? "bg-ink" : "bg-border")}
                />
              )}
            </span>
            <span className="flex flex-col md:pr-2">
              <span className={cn("text-sm", step.state === "upcoming" ? "text-ink-subtle" : "font-medium")}>
                {step.label}
              </span>
              {step.at ? (
                <span className="text-xs text-ink-muted">{orderDateTime.format(step.at)}</span>
              ) : null}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
