"use client";

import dynamic from "next/dynamic";

import { WhenVisible } from "@/components/lazy/when-visible";
import { Skeleton } from "@/components/ui/skeleton";

/** Same footprint as the form (one input row and the small print), so nothing moves when it arrives. */
function NewsletterPlaceholder() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row">
        <Skeleton className="h-touch flex-1" />
        <Skeleton className="h-touch w-[7rem]" />
      </div>
      <Skeleton className="h-6 w-2/3" />
    </div>
  );
}

const NewsletterForm = dynamic(() => import("./newsletter-form").then((mod) => mod.NewsletterForm), {
  ssr: false,
  loading: NewsletterPlaceholder,
});

/**
 * The newsletter sits at the very bottom of the home page, and its form
 * brings React Hook Form and Zod. Loading it as it nears the viewport keeps
 * both out of the home page's first load.
 */
export function LazyNewsletterForm() {
  return (
    <WhenVisible placeholder={<NewsletterPlaceholder />}>
      <NewsletterForm />
    </WhenVisible>
  );
}
