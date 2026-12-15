import { Skeleton } from "@/components/ui/skeleton";

export function TableSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading" className="flex flex-col gap-4">
      <div className="flex gap-3">
        <Skeleton className="h-[40px] w-2xs" />
        <Skeleton className="h-[40px] w-[12rem]" />
      </div>
      <Skeleton className="h-[480px] w-full" />
    </div>
  );
}
