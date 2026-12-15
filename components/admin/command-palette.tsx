"use client";

import { Search } from "lucide-react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { Suspense, useEffect, useState, useSyncExternalStore } from "react";

import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

const loadingFallback = <p className="p-6 text-sm text-ink-muted">Loading…</p>;

/** cmdk and the search UI are fetched the first time the palette opens. */
const loadBody = () => import("./command-palette-body");
const PaletteBody = dynamic(() => loadBody().then((mod) => mod.PaletteBody), {
  ssr: false,
  loading: () => loadingFallback,
});

const subscribeNothing = () => () => {};
function useIsApple(): boolean {
  return useSyncExternalStore(
    subscribeNothing,
    () => /Mac|iPhone|iPad/.test(navigator.userAgent),
    () => false,
  );
}

/** The topbar button and the ⌘K / Ctrl+K shortcut that open the palette. */
export function CommandPalette() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const apple = useIsApple();

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && !event.altKey && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((current) => !current);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <button
        type="button"
        onClick={() => setOpen(true)}
        // Start fetching on intent, so the first open doesn't wait for the network.
        onPointerEnter={() => void loadBody()}
        onFocus={() => void loadBody()}
        aria-keyshortcuts="Meta+K Control+K"
        className={cn(
          "inline-flex h-8 press items-center gap-2 rounded-md border border-border px-3 text-sm text-ink-muted",
          "hover:bg-surface-muted hover:text-ink focus-visible:focus-ring",
        )}
      >
        <Search aria-hidden="true" size={16} strokeWidth={1.5} />
        <span className="sr-only sm:not-sr-only">Search</span>
        <kbd className="hidden rounded-xs border border-border px-1 font-sans text-xs md:inline">
          {apple ? "⌘K" : "Ctrl K"}
        </kbd>
      </button>
      <DialogContent hideClose className="top-[12dvh] max-w-xl translate-y-0 gap-0 overflow-hidden p-0">
        <DialogTitle className="sr-only">Search and commands</DialogTitle>
        <DialogDescription className="sr-only">
          Search orders, customers and products, or jump to a page.
        </DialogDescription>
        {open ? (
          <Suspense fallback={loadingFallback}>
            <PaletteBody
              onNavigate={(href) => {
                setOpen(false);
                router.push(href);
              }}
            />
          </Suspense>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
