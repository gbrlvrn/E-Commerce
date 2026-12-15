import type { MetadataRoute } from "next";

import { getCatalog, getCollections } from "@/features/catalog/queries";
import { journalPosts } from "@/lib/content/journal";
import { LAST_UPDATED } from "@/lib/content/pages";
import { absoluteUrl } from "@/lib/seo";

/** Every public, indexable page. Search results, account and admin are left out on purpose. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, collections] = await Promise.all([getCatalog(), getCollections()]);
  return [
    { url: absoluteUrl("/"), changeFrequency: "weekly", priority: 1 },
    { url: absoluteUrl("/shop"), changeFrequency: "daily", priority: 0.9 },
    ...collections.map((collection) => ({
      url: absoluteUrl(`/shop/${collection.slug}`),
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
    ...products.map((product) => ({
      url: absoluteUrl(`/products/${product.slug}`),
      lastModified: new Date(product.publishedAt),
      changeFrequency: "weekly" as const,
      priority: 0.7,
      // Next writes image URLs into the XML as-is, so escape the query string ourselves.
      images: product.images.slice(0, 1).map((image) => image.url.replaceAll("&", "&amp;")),
    })),
    { url: absoluteUrl("/journal"), changeFrequency: "monthly", priority: 0.5 },
    ...journalPosts.map((post) => ({
      url: absoluteUrl(`/journal/${post.slug}`),
      lastModified: new Date(post.publishedOn),
      changeFrequency: "yearly" as const,
      priority: 0.4,
    })),
    ...["/about", "/contact", "/faq", "/shipping-returns"].map((path) => ({
      url: absoluteUrl(path),
      changeFrequency: "monthly" as const,
      priority: 0.4,
    })),
    ...["/privacy", "/terms"].map((path) => ({
      url: absoluteUrl(path),
      lastModified: new Date(`${LAST_UPDATED}T00:00:00+08:00`),
      changeFrequency: "yearly" as const,
      priority: 0.2,
    })),
  ];
}
