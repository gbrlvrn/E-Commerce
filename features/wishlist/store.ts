"use client";

import { create } from "zustand";

import { GUEST_WISHLIST_KEY, parseGuestWishlist } from "./guest";

/**
 * Which products are saved. "loading" until the header slot says whether the
 * visitor is signed in; "guest" lists live in localStorage, "account" lists
 * on the server.
 */
interface WishlistState {
  ids: string[];
  mode: "loading" | "guest" | "account";
  /** Bumps when something is saved so the header badge can spring. */
  savedCount: number;
  setIds: (ids: string[], mode?: "guest" | "account") => void;
  markSaved: () => void;
}

export const useWishlistStore = create<WishlistState>()((set) => ({
  ids: [],
  mode: "loading",
  savedCount: 0,
  setIds: (ids, mode) => set((state) => ({ ids, mode: mode ?? state.mode })),
  markSaved: () => set((state) => ({ savedCount: state.savedCount + 1 })),
}));

export function readGuestWishlist(): string[] {
  try {
    return parseGuestWishlist(window.localStorage.getItem(GUEST_WISHLIST_KEY));
  } catch {
    // Storage can be blocked (private modes, strict settings): the list just won't persist.
    return [];
  }
}

export function writeGuestWishlist(ids: string[]) {
  try {
    if (ids.length === 0) window.localStorage.removeItem(GUEST_WISHLIST_KEY);
    else window.localStorage.setItem(GUEST_WISHLIST_KEY, JSON.stringify(ids));
  } catch {
    // See readGuestWishlist.
  }
}
