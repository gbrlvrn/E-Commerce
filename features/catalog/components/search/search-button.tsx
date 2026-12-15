"use client";

import { Search } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useState } from "react";

// The overlay's code loads the first time search opens, not with every page.
const SearchOverlay = dynamic(() => import("./search-overlay").then((mod) => mod.SearchOverlay), {
  ssr: false,
});

function isTypingTarget(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))
  );
}

/**
 * A link to /search that opens the instant-search overlay instead when
 * JavaScript is running. "/" and Ctrl/⌘ K open it from anywhere.
 */
export function SearchButton({ className }: { className?: string }) {
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const shortcut =
        (event.key === "k" && (event.metaKey || event.ctrlKey)) ||
        (event.key === "/" && !event.metaKey && !event.ctrlKey && !isTypingTarget(event.target));
      if (!shortcut) return;
      event.preventDefault();
      setLoaded(true);
      setOpen(true);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <>
      <Link
        href="/search"
        className={className}
        aria-keyshortcuts="/ Control+K Meta+K"
        onPointerEnter={() => setLoaded(true)}
        onFocus={() => setLoaded(true)}
        onClick={(event) => {
          // Let modified clicks open /search in a new tab as usual.
          if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
          event.preventDefault();
          setLoaded(true);
          setOpen(true);
        }}
      >
        <Search aria-hidden="true" size={20} strokeWidth={1.5} />
        <span className="sr-only">Search</span>
      </Link>
      {loaded ? <SearchOverlay open={open} onOpenChange={setOpen} /> : null}
    </>
  );
}
