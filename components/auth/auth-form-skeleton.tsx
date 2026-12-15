import { Skeleton } from "@/components/ui/skeleton";

/** Placeholder while the page checks for an existing session. Same rhythm as the real form. */
export function AuthFormSkeleton({ fields }: { fields: number }) {
  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-label="Loading form">
      {Array.from({ length: fields }, (_, index) => (
        <div key={index} className="flex flex-col gap-2">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-touch w-full" />
        </div>
      ))}
      <Skeleton className="h-touch w-full" />
    </div>
  );
}
