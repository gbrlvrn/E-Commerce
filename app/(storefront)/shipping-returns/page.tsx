import type { Metadata } from "next";

import { ContentHeader, ContentSections } from "@/components/editorial/content-page";
import { LAST_UPDATED, shippingSections } from "@/lib/content/pages";

export const metadata: Metadata = {
  title: "Shipping & returns",
  description:
    "Flat ₱150 shipping anywhere in the Philippines, free from ₱3,500. Breakages replaced, 30-day returns.",
  alternates: { canonical: "/shipping-returns" },
};

export default function ShippingReturnsPage() {
  return (
    <div className="container-page flex flex-col gap-12 pt-12 pb-24 md:pt-16">
      <ContentHeader
        title="Shipping & returns"
        intro="Flat ₱150 anywhere in the Philippines, free from ₱3,500. If something breaks on the way, we replace it."
        updated={LAST_UPDATED}
      />
      <ContentSections sections={shippingSections} />
    </div>
  );
}
