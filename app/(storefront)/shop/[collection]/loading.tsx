import { Skeleton } from "@/components/ui/skeleton";
import { ShopResultsSkeleton } from "@/features/catalog/components/shop/shop-results";

/** Shown while a collection page streams in. */
export default function CollectionLoading() {
  return (
    <div className="container-page pb-24" aria-busy="true" aria-label="Loading collection">
      <div className="flex flex-col gap-8 pt-12 pb-8 md:pt-16">
        <Skeleton className="h-16 w-[320px] max-w-full" />
        <Skeleton className="h-touch w-[480px] max-w-full" />
      </div>
      <ShopResultsSkeleton />
    </div>
  );
}
