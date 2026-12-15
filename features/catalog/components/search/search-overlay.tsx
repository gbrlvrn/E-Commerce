"use client";

import { ArrowRight, Clock, Search, X } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Dialog as DialogPrimitive } from "radix-ui";
import { type ReactNode, useEffect, useId, useRef, useState } from "react";

import { Spinner } from "@/components/ui/spinner";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";

import { addRecentSearch, readRecentSearches, writeRecentSearches } from "../../recent-searches";
import type { SearchHit } from "../../types";

const DEBOUNCE_MS = 250;

type Status = "idle" | "loading" | "done" | "error";

interface Option {
  id: string;
  href: string;
  /** Search term to remember when this option is picked. */
  remember: string;
  content: ReactNode;
}

interface SearchResult {
  term: string;
  hits: SearchHit[];
  error: string | null;
}

/**
 * Debounced instant search. Status is derived from whether the last response
 * matches the current term, so while a new one loads the old hits stay on
 * screen instead of flashing empty.
 */
function useSearch(query: string): { hits: SearchHit[]; status: Status; error: string | null } {
  const term = query.trim();
  const [result, setResult] = useState<SearchResult | null>(null);

  useEffect(() => {
    if (term.length < 2) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch(`/api/search?q=${encodeURIComponent(term)}`, {
          signal: controller.signal,
        });
        const body = (await response.json()) as { hits?: SearchHit[]; error?: string };
        if (!response.ok) throw new Error(body.error ?? "Search is unavailable right now.");
        setResult({ term, hits: body.hits ?? [], error: null });
      } catch (caught) {
        if (controller.signal.aborted) return;
        const message = caught instanceof Error ? caught.message : "Search is unavailable right now.";
        setResult({ term, hits: [], error: message });
      }
    }, DEBOUNCE_MS);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [term]);

  if (term.length < 2) return { hits: [], status: "idle", error: null };
  if (result?.term !== term) return { hits: result?.hits ?? [], status: "loading", error: null };
  return { hits: result.hits, status: result.error ? "error" : "done", error: result.error };
}

/** The panel inside the dialog. Radix mounts it on every open, so the query starts empty and recent searches are fresh. */
function SearchPanel({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [recent, setRecent] = useState(readRecentSearches);
  const listId = useId();
  const statusId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const { hits, status, error } = useSearch(query);
  const term = query.trim();

  const remember = (value: string) => {
    const next = addRecentSearch(recent, value);
    setRecent(next);
    writeRecentSearches(next);
  };

  const options: Option[] =
    term.length < 2
      ? recent.map((entry, index) => ({
          id: `recent-${index}`,
          href: `/search?q=${encodeURIComponent(entry)}`,
          remember: entry,
          content: (
            <>
              <Clock aria-hidden="true" size={16} strokeWidth={1.5} className="text-ink-muted" />
              <span className="flex-1">{entry}</span>
            </>
          ),
        }))
      : [
          ...hits.map((hit) => ({
            id: hit.id,
            href: `/products/${hit.slug}`,
            remember: term,
            content: (
              <>
                <span className="relative aspect-[4/5] w-12 shrink-0 overflow-hidden rounded-xs bg-surface-muted">
                  {hit.image ? (
                    <Image
                      src={hit.image.url}
                      alt=""
                      fill
                      sizes="48px"
                      quality={70}
                      placeholder={hit.image.blurDataUrl ? "blur" : "empty"}
                      blurDataURL={hit.image.blurDataUrl ?? undefined}
                      className="object-cover"
                    />
                  ) : null}
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-base text-ink">{hit.name}</span>
                  <span className="truncate text-sm text-ink-muted">{hit.collectionName}</span>
                </span>
                <span className="text-sm text-ink tabular">{formatMoney(hit.priceCents)}</span>
              </>
            ),
          })),
          {
            id: "all",
            href: `/search?q=${encodeURIComponent(term)}`,
            remember: term,
            content: (
              <>
                <Search aria-hidden="true" size={16} strokeWidth={1.5} className="text-ink-muted" />
                <span className="flex-1">
                  See all results for “<span className="text-ink">{term}</span>”
                </span>
                <ArrowRight aria-hidden="true" size={16} strokeWidth={1.5} />
              </>
            ),
          },
        ];

  const activeIndex = Math.min(active, Math.max(options.length - 1, 0));
  const activeOption = options[activeIndex];

  const choose = (option: Option | undefined) => {
    if (!option) return;
    remember(option.remember);
    onClose();
    router.push(option.href);
  };

  const announce =
    status === "error"
      ? error
      : status === "done"
        ? hits.length === 0
          ? `No products match “${term}”.`
          : `${hits.length} product${hits.length === 1 ? "" : "s"} found.`
        : "";

  return (
    <>
      <DialogPrimitive.Title className="sr-only">Search products</DialogPrimitive.Title>
      <DialogPrimitive.Description className="sr-only">
        Results appear as you type. Use the up and down arrows to move through them and Enter to open one.
      </DialogPrimitive.Description>
      <form
        role="search"
        className="flex items-center gap-3 border-b border-border pr-2 pl-4 transition-colors focus-within:border-ink"
        onSubmit={(event) => {
          event.preventDefault();
          choose(activeOption);
        }}
      >
        {status === "loading" ? (
          <Spinner size={20} />
        ) : (
          <Search aria-hidden="true" size={20} strokeWidth={1.5} className="text-ink-muted" />
        )}
        <input
          ref={inputRef}
          type="search"
          role="combobox"
          aria-expanded={options.length > 0}
          aria-controls={listId}
          aria-activedescendant={activeOption ? `${listId}-${activeOption.id}` : undefined}
          aria-describedby={statusId}
          aria-autocomplete="list"
          aria-label="Search products"
          placeholder="Search mugs, vases, linen…"
          autoComplete="off"
          spellCheck={false}
          enterKeyHint="search"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setActive(0);
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown") {
              event.preventDefault();
              setActive((activeIndex + 1) % Math.max(options.length, 1));
            } else if (event.key === "ArrowUp") {
              event.preventDefault();
              setActive((activeIndex - 1 + options.length) % Math.max(options.length, 1));
            }
          }}
          className="h-16 min-w-0 flex-1 bg-transparent text-lg text-ink outline-none placeholder:text-ink-subtle focus-visible:shadow-none [&::-webkit-search-cancel-button]:hidden"
        />
        <DialogPrimitive.Close
          className="inline-flex size-touch items-center justify-center rounded-md text-ink-muted hover:bg-surface-muted hover:text-ink focus-visible:focus-ring"
          aria-label="Close search"
        >
          <X aria-hidden="true" size={20} strokeWidth={1.5} />
        </DialogPrimitive.Close>
      </form>

      <p id={statusId} className="sr-only" aria-live="polite">
        {announce}
      </p>

      <div className="overflow-y-auto overscroll-contain">
        {term.length < 2 && recent.length > 0 ? (
          <div className="flex items-center justify-between px-4 pt-4 pb-1">
            <p className="text-xs font-medium text-ink-muted">Recent searches</p>
            <button
              type="button"
              className="rounded-xs text-xs text-ink-muted underline-offset-4 hover:text-ink hover:underline focus-visible:focus-ring"
              onClick={() => {
                setRecent([]);
                writeRecentSearches([]);
                inputRef.current?.focus();
              }}
            >
              Clear
            </button>
          </div>
        ) : null}

        <ul id={listId} role="listbox" aria-label="Search results" className="flex flex-col p-2">
          {options.map((option, index) => (
            <li
              key={option.id}
              id={`${listId}-${option.id}`}
              role="option"
              aria-selected={index === activeIndex}
              onMouseMove={() => setActive(index)}
              onClick={() => choose(option)}
              className={cn(
                "flex min-h-touch cursor-pointer items-center gap-3 rounded-md px-3 py-2 text-sm text-ink-muted",
                index === activeIndex && "bg-surface-muted text-ink",
              )}
            >
              {option.content}
            </li>
          ))}
        </ul>

        {term.length < 2 && recent.length === 0 ? (
          <p className="px-6 pt-4 pb-8 text-sm text-ink-muted">
            Try “mug”, “linen napkins” or a glaze like “moss”. Typos are fine.
          </p>
        ) : null}
        {status === "done" && hits.length === 0 ? (
          <p className="px-6 pb-6 text-sm text-ink-muted">
            Nothing matches “{term}”. Check the spelling or try a broader word, like “bowl”.
          </p>
        ) : null}
        {status === "error" ? <p className="px-6 pb-6 text-sm text-danger">{error}</p> : null}
      </div>
    </>
  );
}

export function SearchOverlay({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-scrim data-[state=closed]:animate-fade-out data-[state=open]:animate-fade-in" />
        {/* Radix focuses the first focusable element on open: the search input. */}
        <DialogPrimitive.Content className="fixed inset-x-0 top-0 z-50 mx-auto flex max-h-[85dvh] w-full max-w-[720px] flex-col overflow-hidden border-border bg-surface shadow-float data-[state=closed]:animate-pop-out data-[state=open]:animate-pop-in sm:top-16 sm:rounded-lg sm:border">
          <SearchPanel onClose={() => onOpenChange(false)} />
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
