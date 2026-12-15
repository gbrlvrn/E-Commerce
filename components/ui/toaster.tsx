"use client";

import { CircleAlert, CircleCheck, Info, TriangleAlert } from "lucide-react";
import { Toaster as Sonner } from "sonner";

import { useMediaQuery } from "@/lib/hooks/use-media-query";

/**
 * Sonner restyled to the design tokens: bottom-center on mobile, bottom-right
 * on desktop. Every tone pairs its color with an icon and text.
 */
export function Toaster() {
  const isDesktop = useMediaQuery("(min-width: 768px)");

  return (
    <Sonner
      position={isDesktop ? "bottom-right" : "bottom-center"}
      gap={8}
      offset={24}
      mobileOffset={16}
      icons={{
        success: <CircleCheck aria-hidden="true" size={20} strokeWidth={1.5} className="text-success" />,
        error: <CircleAlert aria-hidden="true" size={20} strokeWidth={1.5} className="text-danger" />,
        warning: <TriangleAlert aria-hidden="true" size={20} strokeWidth={1.5} className="text-warning" />,
        info: <Info aria-hidden="true" size={20} strokeWidth={1.5} className="text-info" />,
      }}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            "flex w-full items-start gap-3 rounded-md border border-border bg-surface p-4 text-sm text-ink shadow-float md:w-[360px]",
          title: "font-medium",
          description: "text-ink-muted",
          icon: "mt-px",
          actionButton:
            "press ml-auto h-8 shrink-0 rounded-sm bg-ink px-3 text-sm font-medium text-surface hover:bg-ink/85",
          cancelButton: "press h-8 shrink-0 rounded-sm px-3 text-sm text-ink-muted hover:bg-surface-muted",
          closeButton: "bg-surface border-border text-ink-muted",
        },
      }}
    />
  );
}
