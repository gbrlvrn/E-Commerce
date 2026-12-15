/**
 * Recent searches, kept in localStorage on this device only. Newest first,
 * case-insensitive duplicates removed, capped at five.
 */
const KEY = "nc:recent-searches";
const MAX = 5;

export function addRecentSearch(list: string[], query: string): string[] {
  const term = query.trim().replace(/\s+/g, " ");
  if (term.length < 2) return list;
  return [term, ...list.filter((entry) => entry.toLowerCase() !== term.toLowerCase())].slice(0, MAX);
}

export function readRecentSearches(): string[] {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(parsed)
      ? parsed.filter((entry): entry is string => typeof entry === "string").slice(0, MAX)
      : [];
  } catch {
    return [];
  }
}

export function writeRecentSearches(list: string[]): void {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    // Storage can be full or blocked (private mode). Recent searches are a nicety; skip them.
  }
}
