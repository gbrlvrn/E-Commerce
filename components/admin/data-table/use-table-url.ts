"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useTransition } from "react";

/**
 * Reads and updates an admin table's URL state. Changes that need new rows
 * (filters, sort, page) navigate inside a transition so the old rows stay up,
 * dimmed, until the new page arrives.
 */
export function useTableUrl() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();

  const hrefWith = useCallback(
    (changes: Record<string, string | null>, resetPage = true) => {
      const next = new URLSearchParams(params.toString());
      for (const [key, value] of Object.entries(changes)) {
        if (value === null || value === "") next.delete(key);
        else next.set(key, value);
      }
      if (resetPage && !("page" in changes)) next.delete("page");
      const query = next.toString();
      return query ? `${pathname}?${query}` : pathname;
    },
    [params, pathname],
  );

  const update = useCallback(
    (changes: Record<string, string | null>, resetPage = true) => {
      startTransition(() => router.push(hrefWith(changes, resetPage), { scroll: false }));
    },
    [hrefWith, router],
  );

  const replaceQuery = useCallback(
    (query: string) => {
      startTransition(() => router.push(query ? `${pathname}?${query}` : pathname, { scroll: false }));
    },
    [pathname, router],
  );

  return { params, pending, update, replaceQuery, hrefWith };
}
