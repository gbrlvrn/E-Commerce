"use client";

import { useEffect } from "react";

function send(body: Record<string, string>) {
  const payload = JSON.stringify(body);
  // sendBeacon survives the page being closed; fetch keepalive is the fallback.
  const blob = new Blob([payload], { type: "application/json" });
  if (navigator.sendBeacon?.("/api/events", blob)) return;
  void fetch("/api/events", {
    method: "POST",
    body: payload,
    keepalive: true,
    headers: { "content-type": "application/json" },
  });
}

const VISIT_KEY = "nc_visit_sent";

/** Counts one visit per browser tab session. The server de-duplicates per day. */
export function VisitBeacon() {
  useEffect(() => {
    try {
      if (sessionStorage.getItem(VISIT_KEY)) return;
      sessionStorage.setItem(VISIT_KEY, "1");
    } catch {
      // Storage blocked: the server's per-day de-duplication still applies.
    }
    send({ type: "VISIT" });
  }, []);
  return null;
}

/** Counts a product page view (once per product per visitor per day, server-side). */
export function ProductViewBeacon({ productId }: { productId: string }) {
  useEffect(() => {
    send({ type: "PRODUCT_VIEW", productId });
  }, [productId]);
  return null;
}
