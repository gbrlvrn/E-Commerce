"use client";

import { type ReactNode, useRef, useState } from "react";

import { Button } from "@/components/ui/button";

/** Reveals more server-rendered content in place, then moves focus to it. */
export function ShowMore({ label, children }: { label: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const regionRef = useRef<HTMLDivElement>(null);

  if (open) {
    return (
      <div ref={regionRef} tabIndex={-1} className="outline-none">
        {children}
      </div>
    );
  }

  return (
    <div className="border-t border-border pt-6">
      <Button
        variant="secondary"
        onClick={() => {
          setOpen(true);
          requestAnimationFrame(() => regionRef.current?.focus());
        }}
      >
        {label}
      </Button>
    </div>
  );
}
