import type { Metadata } from "next";

import { photoCredits } from "@/lib/content/credits";
import { unsplashProfileUrl } from "@/lib/images/photos";

export const metadata: Metadata = {
  title: "Photo credits",
  description: "The photographers whose work appears on Nord & Clay.",
  alternates: { canonical: "/credits" },
};

const linkClasses = "rounded-xs underline underline-offset-4 hover:text-ink-muted focus-visible:focus-ring";

export default function CreditsPage() {
  const credits = photoCredits();
  const photoCount = credits.reduce((sum, credit) => sum + credit.photos.length, 0);

  return (
    <div className="container-page flex flex-col gap-12 pt-12 pb-24 md:pt-16">
      <header className="flex max-w-prose flex-col gap-4">
        <h1 className="font-display text-4xl tracking-display">Photo credits</h1>
        <p className="text-base text-ink-muted">
          Nord &amp; Clay is a fictional studio built as a portfolio project. Its {photoCount} photos are by{" "}
          {credits.length} photographers on{" "}
          <a
            href="https://unsplash.com/?utm_source=nord_and_clay&utm_medium=referral"
            className={linkClasses}
          >
            Unsplash
          </a>
          , used under the Unsplash License. Thank you to each of them.
        </p>
      </header>
      <ul className="grid gap-x-6 gap-y-8 border-t border-border pt-8 sm:grid-cols-2 lg:grid-cols-3">
        {credits.map((credit) => (
          <li key={credit.username} className="flex flex-col gap-2">
            <a href={unsplashProfileUrl(credit.username)} className={`w-fit text-lg text-ink ${linkClasses}`}>
              {credit.photographer}
            </a>
            <ul className="flex flex-col gap-1 text-sm text-ink-muted">
              {credit.photos.map((photo) => (
                <li key={photo.id}>{photo.alt}</li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </div>
  );
}
