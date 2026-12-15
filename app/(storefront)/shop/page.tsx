import type { Metadata } from "next";
import { Suspense } from "react";

import { ShopHeader } from "@/features/catalog/components/shop/shop-header";
import { ShopResults, ShopResultsSkeleton } from "@/features/catalog/components/shop/shop-results";
import { getCollections } from "@/features/catalog/queries";
import { breadcrumbJsonLd, JsonLd } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Shop all",
  description:
    "Handmade stoneware, linen and small objects from the Nord & Clay studio. Filter by glaze, material and price.",
  alternates: { canonical: "/shop" },
};

export default async function ShopPage({ searchParams }: PageProps<"/shop">) {
  const collections = await getCollections();
  return (
    <div className="container-page pb-24">
      <JsonLd data={breadcrumbJsonLd([{ name: "Shop all", path: "/shop" }])} />
      <ShopHeader
        title="Shop all"
        description="Everything we make, thrown, glazed and sewn in small batches. Pieces vary slightly, which is the point."
        collections={collections}
      />
      <Suspense fallback={<ShopResultsSkeleton />}>
        <ShopResults searchParams={searchParams} pathname="/shop" />
      </Suspense>
    </div>
  );
}
