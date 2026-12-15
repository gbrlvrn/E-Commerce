import type { Metadata } from "next";
import Link from "next/link";

import { ContentHeader } from "@/components/editorial/content-page";
import { FaqAccordion } from "@/features/contact/faq-accordion";
import { faqs } from "@/lib/content/pages";
import { JsonLd } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Frequently asked questions",
  description: "Answers about payment, shipping, caring for stoneware and linen, and returns at Nord & Clay.",
  alternates: { canonical: "/faq" },
};

const faqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faqs.flatMap((group) =>
    group.items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: { "@type": "Answer", text: item.answer },
    })),
  ),
};

export default function FaqPage() {
  return (
    <div className="container-page flex flex-col gap-12 pt-12 pb-24 md:pt-16">
      <JsonLd data={faqJsonLd} />
      <ContentHeader
        title="Questions, answered"
        intro={
          <>
            Can’t find what you need?{" "}
            <Link
              href="/contact"
              className="rounded-xs text-ink underline underline-offset-4 focus-visible:focus-ring"
            >
              Write to us
            </Link>
            .
          </>
        }
      />
      <div className="flex max-w-[800px] flex-col gap-12">
        {faqs.map((group) => (
          <section key={group.topic} className="flex flex-col gap-4">
            <h2 className="font-display text-2xl">{group.topic}</h2>
            <FaqAccordion topic={group.topic} items={group.items} />
          </section>
        ))}
      </div>
    </div>
  );
}
