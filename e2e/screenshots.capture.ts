import { expect, test, type Page } from "@playwright/test";
import sharp from "sharp";

import { storageState } from "./support/accounts";

/**
 * The README's screenshots, taken from the seeded store: `pnpm build`, then
 * `pnpm screenshots`. Writes docs/screenshots/*.webp.
 */
async function shoot(page: Page, name: string) {
  const png = await page.screenshot();
  await sharp(png).webp({ quality: 82 }).toFile(`docs/screenshots/${name}.webp`);
}

async function settle(page: Page) {
  await page.waitForLoadState("networkidle");
  // Let entrance animations and image fades finish.
  await page.waitForTimeout(1200);
}

test.describe("storefront", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("home, shop, product", async ({ page }) => {
    await page.goto("/");
    await settle(page);
    await shoot(page, "home");

    await page.goto("/shop");
    await settle(page);
    await shoot(page, "shop");

    await page.goto("/products/everyday-mug");
    await settle(page);
    await shoot(page, "product");
  });
});

test.describe("storefront on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });

  test("product", async ({ page }) => {
    await page.goto("/products/everyday-mug");
    await settle(page);
    await shoot(page, "product-mobile");
  });
});

test.describe("admin", () => {
  test.use({ viewport: { width: 1440, height: 900 }, storageState: storageState("admin") });

  test("dashboard, order, analytics", async ({ page }) => {
    await page.goto("/admin?range=90");
    await settle(page);
    await shoot(page, "admin-dashboard");

    await page.goto("/admin/orders?status=shipped");
    const first = page
      .getByRole("main")
      .getByRole("link", { name: /^NC-\d+$/ })
      .first();
    await expect(first).toBeVisible();
    await first.click();
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await settle(page);
    await shoot(page, "admin-order");

    await page.goto("/admin/analytics");
    await settle(page);
    await shoot(page, "admin-analytics");
  });
});
