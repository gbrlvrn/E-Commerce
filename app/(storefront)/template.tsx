import { PageTransition } from "@/components/motion/page-transition";

/** Templates remount on navigation, so each page gets its enter transition. */
export default function StorefrontTemplate({ children }: { children: React.ReactNode }) {
  return <PageTransition>{children}</PageTransition>;
}
