/**
 * Catalog shapes passed from the data layer to pages and client components.
 * Everything is plain and serializable: dates are ISO strings.
 */
import type { VariantOptions } from "@/db/schema/catalog";

export interface CatalogImage {
  id: string;
  url: string;
  alt: string;
  width: number;
  height: number;
  blurDataUrl: string | null;
  /** Set when the photo shows one variant. */
  variantId: string | null;
}

export interface CatalogVariant {
  id: string;
  sku: string;
  title: string;
  options: VariantOptions;
  priceCents: number;
  compareAtCents: number | null;
  stock: number;
  lowStockThreshold: number;
}

export interface CatalogCollectionRef {
  slug: string;
  name: string;
}

/** A product as the grid, rails and search see it. */
export interface CatalogProduct {
  id: string;
  slug: string;
  name: string;
  summary: string;
  material: string;
  featured: boolean;
  /** Merchandising order within the shop. */
  position: number;
  publishedAt: string;
  /** Published in the last 60 days. Computed when the snapshot is cached. */
  isNew: boolean;
  collection: CatalogCollectionRef;
  images: CatalogImage[];
  variants: CatalogVariant[];
  /** Units sold in paid orders over the last 90 days, for "Best selling". */
  unitsSold90d: number;
  rating: { average: number; count: number } | null;
}

export interface CatalogCollection extends CatalogCollectionRef {
  id: string;
  description: string;
  image: Pick<CatalogImage, "url" | "alt" | "blurDataUrl"> | null;
  productCount: number;
}

export interface ProductReview {
  id: string;
  rating: number;
  title: string;
  body: string;
  authorName: string;
  verifiedPurchase: boolean;
  createdAt: string;
}

export interface ReviewSummary {
  average: number;
  count: number;
  /** Count per star, index 0 is one star. */
  distribution: [number, number, number, number, number];
}

/** Everything the product page needs. */
export interface ProductDetail extends CatalogProduct {
  description: string;
  materials: string;
  care: string;
  dimensions: string;
  seoTitle: string | null;
  seoDescription: string | null;
  /** Option names in display order, e.g. ["Glaze", "Size"]. */
  optionNames: string[];
}

export interface SearchHit {
  id: string;
  slug: string;
  name: string;
  summary: string;
  collectionName: string;
  priceCents: number;
  image: Pick<CatalogImage, "url" | "alt" | "blurDataUrl"> | null;
}
