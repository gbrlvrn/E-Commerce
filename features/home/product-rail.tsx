"use client";

import { ArrowLeft, ArrowRight } from "lucide-react";
import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

const arrowClasses =
  "inline-flex size-touch items-center justify-center rounded-full border border-border bg-surface text-ink press transition-opacity hover:bg-surface-muted focus-visible:focus-ring disabled:pointer-events-none disabled:opacity-40";

/**
 * A horizontal row of cards that snaps to each card. Swipe or scroll on touch
 * and trackpads; the arrow buttons page through it for mouse and keyboard.
 */
export function ProductRail({
  label,
  items,
  className,
}: {
  label: string;
  items: { id: string; card: ReactNode }[];
  className?: string;
}) {
  const trackRef = useRef<HTMLUListElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });

  const measure = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    setEdges({
      start: track.scrollLeft <= 4,
      end: track.scrollLeft + track.clientWidth >= track.scrollWidth - 4,
    });
  }, []);

  useEffect(() => {
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [measure]);

  const page = (direction: 1 | -1) => {
    const track = trackRef.current;
    if (!track) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    track.scrollBy({ left: direction * track.clientWidth * 0.8, behavior: reduce ? "auto" : "smooth" });
  };

  return (
    <div className={cn("flex flex-col gap-6", className)}>
      <div className="flex justify-end gap-2">
        <button type="button" className={arrowClasses} disabled={edges.start} onClick={() => page(-1)}>
          <ArrowLeft aria-hidden="true" size={20} strokeWidth={1.5} />
          <span className="sr-only">Previous products</span>
        </button>
        <button type="button" className={arrowClasses} disabled={edges.end} onClick={() => page(1)}>
          <ArrowRight aria-hidden="true" size={20} strokeWidth={1.5} />
          <span className="sr-only">Next products</span>
        </button>
      </div>
      <ul
        ref={trackRef}
        aria-label={label}
        onScroll={measure}
        className="-mx-gutter flex snap-x snap-mandatory scroll-px-gutter [scrollbar-width:thin] gap-4 overflow-x-auto overscroll-x-contain px-gutter pb-2 md:gap-6"
      >
        {items.map((item) => (
          <li key={item.id} className="w-[72%] shrink-0 snap-start sm:w-[40%] lg:w-[calc((100%-72px)/4)]">
            {item.card}
          </li>
        ))}
      </ul>
    </div>
  );
}
