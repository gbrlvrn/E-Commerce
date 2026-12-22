import { ImageResponse } from "next/og";

import { priceRange } from "@/features/catalog/listing";
import { getCatalog, getProduct } from "@/features/catalog/queries";
import { formatMoney } from "@/lib/money";
import { ogColors, ogContentType, OgFooter, ogFonts, ogPhoto, ogSize } from "@/lib/og";
import { absoluteUrl } from "@/lib/seo";
import { site } from "@/lib/site";

export const alt = `A product from ${site.name}`;
export const size = ogSize;
export const contentType = ogContentType;

const PHOTO_WIDTH = 520;

export async function generateStaticParams() {
  const catalog = await getCatalog();
  return catalog.map((product) => ({ slug: product.slug }));
}

/** The product photo on the left; name, material and price on the right. */
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) return new Response("Not found", { status: 404 });

  const cover = product.images[0];
  const photo = cover ? await ogPhoto(absoluteUrl(cover.url), PHOTO_WIDTH, size.height) : null;
  const range = priceRange(product.variants);
  const price =
    range.min === range.max
      ? formatMoney(range.min)
      : `${formatMoney(range.min)} – ${formatMoney(range.max)}`;

  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", background: ogColors.background }}>
      {photo ? (
        // eslint-disable-next-line @next/next/no-img-element -- Satori draws plain <img>; next/image doesn't apply here.
        <img src={photo} alt="" width={PHOTO_WIDTH} height={size.height} style={{ objectFit: "cover" }} />
      ) : (
        <div style={{ width: PHOTO_WIDTH, height: "100%", background: ogColors.panel }} />
      )}
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 64px 52px",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <span
            style={{
              fontFamily: "Inter",
              fontWeight: 500,
              fontSize: 22,
              letterSpacing: 2,
              textTransform: "uppercase",
              color: ogColors.accent,
            }}
          >
            {product.material}
          </span>
          <span
            style={{
              fontFamily: "Inter",
              fontWeight: 600,
              fontSize: 64,
              lineHeight: 1.08,
              color: ogColors.ink,
            }}
          >
            {product.name}
          </span>
          <span style={{ fontFamily: "Inter", fontSize: 34, color: ogColors.ink }}>{price}</span>
        </div>
        <OgFooter tagline="Made by hand" />
      </div>
    </div>,
    {
      ...size,
      fonts: await ogFonts(`${product.material.toUpperCase()}${product.name}${price}EcommerceMade by hand`),
    },
  );
}
