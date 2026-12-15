"use client";

import { CircleAlert } from "lucide-react";
import { useId, type ReactNode } from "react";

import { cn } from "@/lib/utils";

import { Label } from "./label";

/** Props a field passes to its control so label, help text and error are linked. */
export interface FieldControlProps {
  id: string;
  "aria-describedby": string | undefined;
  "aria-invalid": true | undefined;
  "aria-required": true | undefined;
}

interface FieldProps {
  label: ReactNode;
  /** Help text shown under the control. */
  description?: ReactNode;
  /** Error message. Passing one marks the control invalid. */
  error?: string;
  required?: boolean;
  /** Visually hide the label (it is still read by screen readers). */
  hideLabel?: boolean;
  /** Content placed at the end of the label row, e.g. "Forgot password?". */
  labelAction?: ReactNode;
  className?: string;
  /** Explicit id, otherwise one is generated. */
  id?: string;
  children: (control: FieldControlProps) => ReactNode;
}

/**
 * Wires a label, help text and inline error to a control with ids,
 * aria-describedby and aria-invalid. The control comes from the render prop
 * so this works with any input, select or custom widget.
 */
export function Field({
  label,
  description,
  error,
  required,
  hideLabel,
  labelAction,
  className,
  id: idProp,
  children,
}: FieldProps) {
  const generated = useId();
  const id = idProp ?? generated;
  const descriptionId = description ? `${id}-description` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [errorId, descriptionId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <div className={cn("flex items-baseline justify-between gap-4", hideLabel && "sr-only")}>
        <Label htmlFor={id}>
          {label}
          {required ? (
            <span className="text-ink-muted" aria-hidden="true">
              {" "}
              *
            </span>
          ) : null}
        </Label>
        {labelAction}
      </div>
      {children({
        id,
        "aria-describedby": describedBy,
        "aria-invalid": error ? true : undefined,
        "aria-required": required ? true : undefined,
      })}
      {error ? <FieldError id={errorId}>{error}</FieldError> : null}
      {description ? (
        <p id={descriptionId} className="text-sm text-ink-muted">
          {description}
        </p>
      ) : null}
    </div>
  );
}

export function FieldError({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <p id={id} className="flex items-start gap-1 text-sm text-danger">
      {/* 1lh keeps the icon centred on the first line of text. */}
      <span className="flex h-[1lh] shrink-0 items-center">
        <CircleAlert aria-hidden="true" size={16} strokeWidth={1.5} />
      </span>
      <span>{children}</span>
    </p>
  );
}
