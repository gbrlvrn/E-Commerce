import type { Metadata } from "next";

import { ContentHeader, ContentSections } from "@/components/editorial/content-page";
import { LAST_UPDATED, privacySections } from "@/lib/content/pages";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: "What Nord & Clay collects, why, who it is shared with and how to have it deleted.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <div className="container-page flex flex-col gap-12 pt-12 pb-24 md:pt-16">
      <ContentHeader title="Privacy policy" updated={LAST_UPDATED} />
      <ContentSections sections={privacySections} />
    </div>
  );
}
