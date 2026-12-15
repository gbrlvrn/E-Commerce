import { Heart, Search } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { FieldError } from "@/components/ui/field";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";

import { Section, Specimen } from "./section";

function ProductCardSkeleton() {
  return (
    <div className="flex flex-col gap-3">
      <Skeleton className="aspect-[4/5] w-full rounded-xs" />
      <Skeleton className="h-4 w-3/4" />
      <Skeleton className="h-4 w-1/3" />
    </div>
  );
}

export function Feedback() {
  return (
    <Section
      id="feedback"
      title="Loading, empty and error states"
      description="Skeletons copy the real layout so nothing shifts when data arrives. Every empty state offers a next step."
    >
      <div className="flex flex-col gap-12">
        <Specimen label="Skeleton: product grid (4:5 images)">
          <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
            {Array.from({ length: 4 }, (_, index) => (
              <ProductCardSkeleton key={index} />
            ))}
          </div>
        </Specimen>

        <div className="grid gap-6 md:grid-cols-2">
          <Specimen label="Empty state" className="rounded-md border border-border bg-surface">
            <EmptyState
              as="h3"
              icon={Heart}
              title="Nothing saved yet"
              description="Tap the heart on any piece to keep it here for later."
            >
              <Button asChild variant="secondary" size="sm">
                <Link href="/shop">Browse the shop</Link>
              </Button>
            </EmptyState>
          </Specimen>
          <Specimen label="No results" className="rounded-md border border-border bg-surface">
            <EmptyState
              as="h3"
              icon={Search}
              title="No pieces match “celadon pitcher”"
              description="Check the spelling, or try a broader word like “pitcher”."
            >
              <Button variant="secondary" size="sm">
                Clear filters
              </Button>
            </EmptyState>
          </Specimen>
        </div>

        <div className="flex flex-wrap items-center gap-8">
          <Specimen label="Spinner 16 · 20 · 24">
            <div className="flex items-center gap-4 text-ink">
              <Spinner size={16} label="Loading" />
              <Spinner size={20} label="Loading" />
              <Spinner size={24} label="Loading" />
            </div>
          </Specimen>
          <Specimen label="Inline error">
            <FieldError>Card number is incomplete</FieldError>
          </Specimen>
        </div>
      </div>
    </Section>
  );
}
