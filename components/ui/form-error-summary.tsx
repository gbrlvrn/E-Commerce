"use client";

import { CircleAlert } from "lucide-react";

export interface FormErrorSummaryItem {
  /** id of the control the error belongs to. */
  id: string;
  message: string;
}

interface FormErrorSummaryProps {
  title?: string;
  errors: FormErrorSummaryItem[];
  /** Changes on every failed submit so the alert remounts and is announced again. */
  submitCount: number;
}

/**
 * For long forms: lists every error with a link to its field. Focus goes to
 * the first invalid field (React Hook Form's shouldFocusError); this summary
 * is a live alert, so screen readers announce it without moving focus.
 */
export function FormErrorSummary({
  title = "Please fix the following before continuing",
  errors,
  submitCount,
}: FormErrorSummaryProps) {
  if (errors.length === 0 || submitCount === 0) return null;

  return (
    <div
      key={submitCount}
      role="alert"
      aria-labelledby="form-error-summary-title"
      className="rounded-md border border-danger/30 bg-danger-soft p-4 text-danger"
    >
      <p id="form-error-summary-title" className="flex items-center gap-2 text-sm font-medium">
        <CircleAlert aria-hidden="true" size={16} strokeWidth={1.5} />
        {title}
      </p>
      <ul className="mt-2 flex list-disc flex-col gap-1 pl-8 text-sm">
        {errors.map((error) => (
          <li key={error.id}>
            <a
              href={`#${error.id}`}
              className="rounded-xs underline underline-offset-2 focus-visible:focus-ring"
              onClick={(event) => {
                event.preventDefault();
                document.getElementById(error.id)?.focus();
              }}
            >
              {error.message}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
