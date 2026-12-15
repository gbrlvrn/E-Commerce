"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Warns before leaving a form with unsaved changes: the browser's own prompt
 * on reload or close, and a confirm dialog (the caller renders it) for in-app
 * links. Browser back and forward within the app are not intercepted.
 */
export function useUnsavedChanges(dirty: boolean) {
  const router = useRouter();
  const [pendingHref, setPendingHref] = useState<string | null>(null);
  // Set once the form has saved or the person chose to leave, so the guard steps aside.
  const bypass = useRef(false);

  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (bypass.current) return;
      event.preventDefault();
    };
    // Capture phase on the document runs before React's own listeners, so the Link never navigates.
    const onClick = (event: MouseEvent) => {
      if (bypass.current || event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (
        !(anchor instanceof HTMLAnchorElement) ||
        anchor.target === "_blank" ||
        anchor.hasAttribute("download")
      )
        return;
      const url = new URL(anchor.href);
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname && url.search === window.location.search) return;
      event.preventDefault();
      event.stopPropagation();
      setPendingHref(`${url.pathname}${url.search}${url.hash}`);
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [dirty]);

  const leave = useCallback(() => {
    if (!pendingHref) return;
    bypass.current = true;
    router.push(pendingHref);
  }, [pendingHref, router]);

  const stay = useCallback(() => setPendingHref(null), []);

  /** Call before navigating away on purpose, e.g. after a successful save. */
  const allowLeave = useCallback(() => {
    bypass.current = true;
  }, []);

  return { pendingHref, leave, stay, allowLeave };
}
