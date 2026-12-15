import type { Metadata } from "next";

import { ContentHeader, ContentSections } from "@/components/editorial/content-page";
import { LAST_UPDATED, termsSections } from "@/lib/content/pages";

export const metadata: Metadata = {
  title: "Terms of sale",
  description: "How orders, payment, handmade variation and discount codes work at Nord & Clay.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <div className="container-page flex flex-col gap-12 pt-12 pb-24 md:pt-16">
      <ContentHeader title="Terms of sale" updated={LAST_UPDATED} />
      <ContentSections sections={termsSections} />
    </div>
  );
}
