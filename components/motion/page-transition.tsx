import { ViewTransition, type ReactNode } from "react";

/**
 * Fades the main content in with an 8px rise on client navigations, using the
 * browser View Transitions API through React's <ViewTransition>. Browsers
 * without support swap content instantly. The header and admin chrome have
 * their own view-transition-name and never animate (see app/globals.css).
 */
export function PageTransition({ children }: { children: ReactNode }) {
  return (
    <ViewTransition enter="page-in" exit="page-out" default="none">
      {children}
    </ViewTransition>
  );
}
