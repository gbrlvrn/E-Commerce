import { Skeleton } from "@/components/ui/skeleton";

/** Shown while a journal post streams in. */
export default function JournalPostLoading() {
  return (
    <div
      className="container-page flex flex-col gap-12 pt-8 pb-24"
      aria-busy="true"
      aria-label="Loading post"
    >
      <Skeleton className="h-6 w-[160px]" />
      <div className="mx-auto flex w-full max-w-prose flex-col gap-4">
        <Skeleton className="h-4 w-[120px]" />
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-6 w-3/4" />
      </div>
      <Skeleton className="mx-auto aspect-[3/2] w-full max-w-[1120px] rounded-xs" />
    </div>
  );
}
