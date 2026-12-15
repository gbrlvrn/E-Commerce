"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";

/**
 * Renders `placeholder` until the spot comes within `margin` of the viewport,
 * then `children`. For components far down a page whose code shouldn't be
 * part of the first load (pair it with next/dynamic). The placeholder should
 * match the final height so nothing shifts.
 */
export function WhenVisible({
  children,
  placeholder,
  margin = "400px",
}: {
  children: ReactNode;
  placeholder: ReactNode;
  margin?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node || visible) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) setVisible(true);
      },
      { rootMargin: margin },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [margin, visible]);

  return <div ref={ref}>{visible ? children : placeholder}</div>;
}
