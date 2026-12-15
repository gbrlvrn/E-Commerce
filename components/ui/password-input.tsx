"use client";

import { Eye, EyeOff } from "lucide-react";
import { useState, type ComponentProps } from "react";

import { passwordStrength } from "@/lib/validations/common";
import { cn } from "@/lib/utils";

import { Input } from "./input";

/** Password input with a show/hide toggle. */
export function PasswordInput({ className, ...props }: Omit<ComponentProps<"input">, "type">) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <Input type={visible ? "text" : "password"} className={cn("pr-12", className)} {...props} />
      <button
        type="button"
        onClick={() => setVisible((value) => !value)}
        aria-pressed={visible}
        aria-controls={props.id}
        className="absolute inset-y-0 right-0 inline-flex w-touch items-center justify-center rounded-r-sm text-ink-muted hover:text-ink focus-visible:focus-ring"
      >
        {visible ? (
          <EyeOff aria-hidden="true" size={16} strokeWidth={1.5} />
        ) : (
          <Eye aria-hidden="true" size={16} strokeWidth={1.5} />
        )}
        <span className="sr-only">{visible ? "Hide password" : "Show password"}</span>
      </button>
    </div>
  );
}

const strengthLabels = ["Too short", "Weak", "Fair", "Good", "Strong"] as const;

/** Live strength meter. Four segments plus a text label, so it never relies on color alone. */
export function PasswordStrengthMeter({ password, id }: { password: string; id?: string }) {
  const score = passwordStrength(password);
  if (password.length === 0) return null;

  return (
    <div id={id} className="flex items-center gap-3" aria-live="polite">
      <div className="grid flex-1 grid-cols-4 gap-1" aria-hidden="true">
        {[1, 2, 3, 4].map((segment) => (
          <span
            key={segment}
            className={cn(
              "h-1 rounded-full bg-border transition-colors duration-150",
              segment <= score && (score <= 1 ? "bg-danger" : score === 2 ? "bg-warning" : "bg-success"),
            )}
          />
        ))}
      </div>
      <span className="w-[72px] text-right text-xs text-ink-muted">
        <span className="sr-only">Password strength: </span>
        {strengthLabels[score]}
      </span>
    </div>
  );
}
