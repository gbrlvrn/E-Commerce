import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";

import { ContentHeader } from "@/components/editorial/content-page";
import { ContactForm, ContactFormFromUrl } from "@/features/contact/contact-form";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contact",
  description: "Questions about an order, a piece or a commission? Write to the Nord & Clay studio.",
  alternates: { canonical: "/contact" },
};

const linkClasses = "rounded-xs text-ink underline underline-offset-4 focus-visible:focus-ring";

export default function ContactPage() {
  return (
    <div className="container-page grid gap-12 pt-12 pb-24 md:grid-cols-12 md:pt-16">
      <div className="flex flex-col gap-8 md:col-span-5">
        <ContentHeader
          title="Write to the studio"
          intro="Questions about an order, a glaze or a commission. We reply within two working days."
        />
        <dl className="flex flex-col gap-4 text-sm">
          <div className="flex flex-col gap-1">
            <dt className="text-ink-muted">Email</dt>
            <dd>
              <a href={`mailto:${site.email}`} className={linkClasses}>
                {site.email}
              </a>
            </dd>
          </div>
          <div className="flex flex-col gap-1">
            <dt className="text-ink-muted">Studio hours</dt>
            <dd>Monday to Friday, 9am to 5pm (Philippine time)</dd>
          </div>
          <div className="flex flex-col gap-1">
            <dt className="text-ink-muted">Before you write</dt>
            <dd>
              Shipping times and returns are on{" "}
              <Link href="/shipping-returns" className={linkClasses}>
                Shipping &amp; returns
              </Link>
              , and common questions on the{" "}
              <Link href="/faq" className={linkClasses}>
                FAQ
              </Link>
              .
            </dd>
          </div>
        </dl>
      </div>
      <div className="md:col-span-6 md:col-start-7">
        <Suspense fallback={<ContactForm />}>
          <ContactFormFromUrl />
        </Suspense>
      </div>
    </div>
  );
}
