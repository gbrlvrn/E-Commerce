"use client";

import { ArrowLeft, ArrowRight } from "lucide-react";
import { type ReactNode, useCallback, useEffect, useId, useRef, useState } from "react";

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
  const trackId = useId();
  const [edges, setEdges] = useState({ start: true, end: false, progress: 0 });

  const measure = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    setEdges({
      start: track.scrollLeft <= 4,
      end: track.scrollLeft + track.clientWidth >= track.scrollWidth - 4,
      progress: track.scrollWidth
        ? Math.min(1, (track.scrollLeft + track.clientWidth) / track.scrollWidth)
        : 1,
    });
  }, []);

  useEffect(() => {
    measure();
    const observer = new ResizeObserver(measure);
    if (trackRef.current) observer.observe(trackRef.current);
    return () => observer.disconnect();
  }, [measure]);

  const page = (direction: 1 | -1) => {
    const track = trackRef.current;
    if (!track) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    track.scrollBy({ left: direction * track.clientWidth * 0.8, behavior: reduce ? "auto" : "smooth" });
  };

  return (
    <div className={cn("flex flex-col gap-6", className)}>
      <div className="flex items-center gap-4">
        <p className="mr-auto text-sm text-ink-muted">{items.length} pieces to discover</p>
        <button
          type="button"
          aria-controls={trackId}
          className={arrowClasses}
          disabled={edges.start}
          onClick={() => page(-1)}
        >
          <ArrowLeft aria-hidden="true" size={20} strokeWidth={1.5} />
          <span className="sr-only">Previous products</span>
        </button>
        <button
          type="button"
          aria-controls={trackId}
          className={arrowClasses}
          disabled={edges.end}
          onClick={() => page(1)}
        >
          <ArrowRight aria-hidden="true" size={20} strokeWidth={1.5} />
          <span className="sr-only">Next products</span>
        </button>
      </div>
      <ul
        ref={trackRef}
        id={trackId}
        tabIndex={0}
        aria-label={label}
        onScroll={measure}
        className="-mx-gutter scrollbar-none flex snap-x snap-mandatory scroll-px-gutter gap-4 overflow-x-auto overscroll-x-contain px-gutter py-2 focus-visible:focus-ring md:gap-6"
      >
        {items.map((item) => (
          <li key={item.id} className="w-[72%] shrink-0 snap-start sm:w-[40%] lg:w-[calc((100%-72px)/4)]">
            {item.card}
          </li>
        ))}
      </ul>
      <div aria-hidden="true" className="h-1 overflow-hidden rounded-full bg-border">
        <div
          className="h-full origin-left rounded-full bg-ink transition-transform duration-150 motion-reduce:transition-none"
          style={{ transform: `scaleX(${edges.progress})` }}
        />
      </div>
    </div>
  );
}
