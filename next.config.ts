import type { NextConfig } from "next";

import { validateEnvAtBoot } from "./lib/env";

validateEnvAtBoot();

const isDev = process.env.NODE_ENV === "development";
const isHttps = (process.env.NEXT_PUBLIC_SITE_URL ?? "").startsWith("https://");

/**
 * Content-Security-Policy as an allowlist, sent as a static header.
 *
 * A per-request nonce policy would force every page to render dynamically:
 * Next.js can't put a nonce into a prerendered shell, so it disables static
 * generation, ISR and partial prerendering, which the catalog relies on.
 * Scripts therefore allow 'self' plus 'unsafe-inline' (the App Router streams
 * its payload in inline scripts), and the rest is locked down: no plugins, no
 * <base> hijacking, no framing, forms and connections to our own origin, and
 * images only from our origin, Unsplash and Vercel Blob.
 * Vercel Analytics and Speed Insights are served from our own origin (/_vercel).
 */
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://images.unsplash.com https://*.public.blob.vercel-storage.com",
  "font-src 'self'",
  `connect-src 'self'${isDev ? " ws://localhost:* ws://127.0.0.1:*" : ""}`,
  "frame-src 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  // Checkout and Google sign-in leave the site by redirect after a submit.
  "form-action 'self' https://checkout.stripe.com https://accounts.google.com",
  "frame-ancestors 'none'",
  "manifest-src 'self'",
  "worker-src 'self' blob:",
  ...(isHttps ? ["upgrade-insecure-requests"] : []),
].join("; ");

/** Static security headers, on every route. */
const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), browsing-topics=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
  poweredByHeader: false,
  images: {
    // Seed photography is hotlinked from Unsplash (see CREDITS.md); admin uploads live on Vercel Blob.
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com", pathname: "/**" },
      { protocol: "https", hostname: "*.public.blob.vercel-storage.com", pathname: "/products/**" },
    ],
    formats: ["image/avif", "image/webp"],
    qualities: [70, 85],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
