import type { Metadata } from "next";
import Link from "next/link";

import { ContentHeader, ContentSections } from "@/components/editorial/content-page";
import { EditorialImage } from "@/components/editorial/editorial-image";
import { Button } from "@/components/ui/button";
import { editorialPhotos } from "@/lib/content/editorial-photos";
import { aboutSections } from "@/lib/content/pages";

export const metadata: Metadata = {
  title: "About the studio",
  description:
    "Nord & Clay is a small studio making stoneware, linen and objects for the home in small batches.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <div className="container-page flex flex-col gap-16 pt-12 pb-24 md:pt-16">
      <ContentHeader
        title="About the studio"
        intro="A small studio making stoneware, linen and objects for everyday use, by hand and in small batches."
      />
      <EditorialImage
        photo={editorialPhotos.studio}
        ratio="3:2"
        sizes="(min-width: 1440px) 1376px, 100vw"
        priority
      />
      <div className="grid gap-12 md:grid-cols-12">
        <div className="md:col-span-7">
          <ContentSections sections={aboutSections} />
        </div>
        <div className="flex flex-col gap-6 md:col-span-4 md:col-start-9">
          <EditorialImage photo={editorialPhotos.hands} ratio="4:5" sizes="(min-width: 768px) 33vw, 100vw" />
          <p className="text-sm text-ink-muted">
            Nord &amp; Clay is a fictional studio, built as a portfolio project. The photographs are by real
            photographers on Unsplash; see the{" "}
            <Link
              href="/credits"
              className="rounded-xs underline underline-offset-4 focus-visible:focus-ring"
            >
              photo credits
            </Link>
            .
          </p>
          <Button asChild variant="primary" className="self-start">
            <Link href="/shop">Browse the shop</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
