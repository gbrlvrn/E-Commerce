import type { CSSProperties, ReactNode } from "react";

/**
 * Headline lines rise out of a clip-path mask, 60ms apart, once on load.
 *
 * Pure CSS (the hero-line keyframes in app/globals.css), so it starts with the
 * first paint instead of waiting for JavaScript: on a slow phone, a
 * JS-driven version left the headline invisible until hydration finished.
 * The text is in the HTML from the start, so it is indexed and read by
 * screen readers immediately. Reduced motion keeps only a short fade.
 */
export function HeroHeadline({ lines, className }: { lines: ReactNode[]; className?: string }) {
  return (
    <h1 className={className}>
      {lines.map((line, index) => (
        <span key={index} className="block overflow-hidden pb-1">
          <span
            className="hero-line block"
            style={{ "--hero-line-delay": `${100 + index * 60}ms` } as CSSProperties}
          >
            {line}
          </span>
        </span>
      ))}
    </h1>
  );
}

/** The hero photo settles from 1.04 to 1, once, also in CSS. */
export function HeroImageSettle({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={`hero-settle ${className ?? ""}`}>{children}</div>;
}
