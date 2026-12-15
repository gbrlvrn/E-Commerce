import { Skeleton } from "@/components/ui/skeleton";

/** Shown while a product page streams in; mirrors its layout so nothing jumps. */
export default function ProductLoading() {
  return (
    <div
      className="container-page flex flex-col gap-8 pt-6 pb-24"
      aria-busy="true"
      aria-label="Loading product"
    >
      <Skeleton className="h-4 w-[240px]" />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-12 lg:gap-12">
        <Skeleton className="aspect-[4/5] w-full rounded-xs lg:col-span-7" />
        <div className="flex flex-col gap-4 lg:col-span-5">
          <Skeleton className="h-12 w-3/4" />
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-8 w-1/3" />
          <Skeleton className="h-touch w-full" />
          <Skeleton className="h-touch w-full" />
        </div>
      </div>
    </div>
  );
}
