import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

import { type DemoRole, storageState } from "./support/accounts";

/** WCAG 2.2 AA, the spec's bar. */
const tags = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

async function audit(page: Page, path: string) {
  await page.goto(path);
  await page.waitForLoadState("networkidle");
  const results = await new AxeBuilder({ page }).withTags(tags).analyze();
  const summary = results.violations.map(
    (violation) =>
      `${violation.id} (${violation.impact}): ${violation.nodes.map((node) => node.target.join(" ")).join(", ")}`,
  );
  expect(summary, `axe violations on ${path}`).toEqual([]);
}

const pages: Record<"guest" | DemoRole, string[]> = {
  guest: [
    "/",
    "/shop",
    "/products/everyday-mug",
    "/search?q=bowl",
    "/cart",
    "/login",
    "/register",
    "/faq",
    "/contact",
  ],
  customer: ["/account", "/account/orders", "/account/addresses", "/wishlist"],
  staff: [],
  admin: [
    "/admin",
    "/admin/orders",
    "/admin/products",
    "/admin/products/new",
    "/admin/inventory",
    "/admin/customers",
    "/admin/analytics",
    "/admin/discounts",
    "/admin/reviews",
    "/admin/settings",
    "/admin/settings/team",
    "/admin/settings/audit",
  ],
};

for (const [who, paths] of Object.entries(pages) as ["guest" | DemoRole, string[]][]) {
  test.describe(`axe: ${who}`, () => {
    if (who !== "guest") test.use({ storageState: storageState(who) });
    for (const path of paths) {
      test(path, async ({ page }) => {
        await audit(page, path);
      });
    }
  });
}
