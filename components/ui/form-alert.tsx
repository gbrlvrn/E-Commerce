import { CircleAlert, CircleCheck } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/** Form-level message: a server error after submit, or a success confirmation. Announced when it appears. */
export function FormAlert({
  tone = "danger",
  children,
}: {
  tone?: "danger" | "success";
  children: ReactNode;
}) {
  const Icon = tone === "danger" ? CircleAlert : CircleCheck;
  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      className={cn(
        "flex items-start gap-2 rounded-md border p-4 text-sm",
        tone === "danger"
          ? "border-danger/30 bg-danger-soft text-danger"
          : "border-success/30 bg-success-soft text-success",
      )}
    >
      <span className="flex h-[1lh] shrink-0 items-center">
        <Icon aria-hidden="true" size={16} strokeWidth={1.5} />
      </span>
      <div>{children}</div>
    </div>
  );
}
