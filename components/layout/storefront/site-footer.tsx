import { cacheLife } from "next/cache";
import Link from "next/link";

import { Wordmark } from "@/components/brand/wordmark";
import { footerNav, site } from "@/lib/site";

const linkClasses =
  "inline-flex min-h-touch items-center rounded-xs text-sm text-ink-muted transition-colors duration-150 hover:text-ink focus-visible:focus-ring md:min-h-8";

/** Reading the clock is request-time data; caching it daily keeps the footer static. */
async function CurrentYear() {
  "use cache";
  cacheLife("days");
  return <>{new Date().getFullYear()}</>;
}

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-border bg-surface-muted">
      <div className="container-page grid gap-12 py-16 md:grid-cols-12">
        <div className="flex flex-col gap-4 md:col-span-5">
          <Wordmark className="self-start text-2xl" />
          <p className="max-w-sm text-sm text-ink-muted">{site.description}</p>
          <p className="text-sm text-ink-muted">
            Questions about an order?{" "}
            <a
              href={`mailto:${site.email}`}
              className="rounded-xs text-ink underline underline-offset-4 focus-visible:focus-ring"
            >
              {site.email}
            </a>
          </p>
        </div>
        {footerNav.map((group) => (
          <nav key={group.title} aria-label={group.title} className="md:col-span-2">
            <h2 className="mb-2 text-sm font-medium text-ink">{group.title}</h2>
            <ul className="flex flex-col">
              {group.links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className={linkClasses}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-border">
        <div className="container-page flex flex-col gap-2 py-6 text-xs text-ink-muted sm:flex-row sm:items-center sm:justify-between">
          <p>
            © <CurrentYear /> {site.name}. A fictional studio, built as a portfolio project.
          </p>
          <ul className="flex gap-6">
            <li>
              <Link href="/credits" className={linkClasses}>
                Photo credits
              </Link>
            </li>
            <li>
              <Link href="/privacy" className={linkClasses}>
                Privacy
              </Link>
            </li>
            <li>
              <Link href="/terms" className={linkClasses}>
                Terms
              </Link>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
