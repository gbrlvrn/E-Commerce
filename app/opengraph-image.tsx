import { ImageResponse } from "next/og";

import { ogColors, ogContentType, OgFooter, ogFonts, ogSize } from "@/lib/og";
import { site } from "@/lib/site";

export const alt = `${site.name}: ${site.tagline}`;
export const size = ogSize;
export const contentType = ogContentType;

const headline = "Stoneware and linen, made by hand in small batches.";
const kicker = "Shop the studio";

export default async function Image() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "72px 80px 56px",
        background: ogColors.background,
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
        <span
          style={{
            fontFamily: "Inter",
            fontWeight: 500,
            fontSize: 24,
            letterSpacing: 2,
            textTransform: "uppercase",
            color: ogColors.accent,
          }}
        >
          {kicker}
        </span>
        <span
          style={{
            fontFamily: "Inter",
            fontWeight: 600,
            fontSize: 80,
            lineHeight: 1.08,
            color: ogColors.ink,
            maxWidth: 940,
          }}
        >
          {headline}
        </span>
      </div>
      <OgFooter tagline={site.tagline} />
    </div>,
    {
      ...size,
      fonts: await ogFonts(`${headline}${kicker.toUpperCase()}Ecommerce${site.tagline}`),
    },
  );
}
