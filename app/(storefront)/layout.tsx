import { SmoothScroll } from "@/components/motion/smooth-scroll";
import { AnnouncementBar, SiteHeader } from "@/components/layout/storefront/site-header";
import { SiteFooter } from "@/components/layout/storefront/site-footer";
import { VisitBeacon } from "@/features/analytics/beacon";

export default function StorefrontLayout({ children }: LayoutProps<"/">) {
  return (
    <SmoothScroll>
      <div className="flex min-h-dvh flex-col">
        <AnnouncementBar />
        <SiteHeader />
        <main id="main" tabIndex={-1} className="flex-1 outline-none">
          {children}
        </main>
        <SiteFooter />
        <VisitBeacon />
      </div>
    </SmoothScroll>
  );
}
