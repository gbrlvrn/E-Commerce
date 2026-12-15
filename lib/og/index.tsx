import "server-only";

import { cacheLife } from "next/cache";

/**
 * Shared pieces for the share images (next/og). Satori renders inline styles
 * only, so the palette is repeated here from app/globals.css.
 */
export const ogSize = { width: 1200, height: 630 };
export const ogContentType = "image/png";

export const ogColors = {
  background: "#F7F5F0",
  panel: "#EFECE5",
  ink: "#161513",
  muted: "#5E5A52",
  accent: "#B5532E",
  border: "#E2DED5",
} as const;

interface OgFont {
  name: string;
  data: ArrayBuffer;
  weight: 400 | 500;
  style: "normal";
}

/**
 * Loads a Google font subset holding only the characters drawn. Satori needs
 * TTF/OTF, and the CSS API returns TTF when asked without a modern user agent.
 * Returns null if Google is unreachable; the image then falls back to the
 * built-in sans, which is better than no image. Cached per family, weight
 * and text, so Google is asked once per distinct card.
 */
async function loadGoogleFont(family: string, weight: 400 | 500, text: string): Promise<OgFont | null> {
  "use cache";
  cacheLife("max");
  try {
    const query = new URLSearchParams({ family: `${family}:wght@${weight}`, text });
    const css = await (await fetch(`https://fonts.googleapis.com/css2?${query.toString()}`)).text();
    const source = /src: url\((.+?)\) format\('(?:opentype|truetype)'\)/.exec(css)?.[1];
    if (!source) return null;
    const response = await fetch(source);
    if (!response.ok) return null;
    return { name: family, data: await response.arrayBuffer(), weight, style: "normal" };
  } catch {
    return null;
  }
}

/** Instrument Serif for the headline, Geist for the small print, both subset to `text`. */
export async function ogFonts(text: string): Promise<OgFont[]> {
  const fonts = await Promise.all([
    loadGoogleFont("Instrument Serif", 400, text),
    loadGoogleFont("Geist", 400, text),
    loadGoogleFont("Geist", 500, text),
  ]);
  return fonts.filter((font): font is OgFont => font !== null);
}

/** The wordmark and tagline row along the bottom of every card. */
export function OgFooter({ tagline }: { tagline: string }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        borderTop: `1px solid ${ogColors.border}`,
        paddingTop: 28,
        fontFamily: "Geist",
        fontSize: 24,
        color: ogColors.muted,
      }}
    >
      <span style={{ fontFamily: "Instrument Serif", fontSize: 36, color: ogColors.ink }}>
        Nord &amp; Clay
      </span>
      <span>{tagline}</span>
    </div>
  );
}

/**
 * Fetches a product photo and re-encodes it as a cropped JPEG data URL.
 * Satori can't decode WebP or AVIF (uploads are stored as WebP), and an
 * oversized source would slow every render. Null if the photo can't be read.
 */
export async function ogPhoto(source: string, width: number, height: number): Promise<string | null> {
  "use cache";
  // A product's photo URL changes when the photo does, so the URL is the cache key.
  cacheLife("max");
  try {
    const response = await fetch(source);
    if (!response.ok) return null;
    const { default: sharp } = await import("sharp");
    const jpeg = await sharp(Buffer.from(await response.arrayBuffer()))
      .resize(width, height, { fit: "cover", position: "attention" })
      .jpeg({ quality: 82, mozjpeg: true })
      .toBuffer();
    return `data:image/jpeg;base64,${jpeg.toString("base64")}`;
  } catch {
    return null;
  }
}
