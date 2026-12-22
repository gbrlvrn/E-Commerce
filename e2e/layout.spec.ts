import { expect, test, type Page } from "@playwright/test";

import { storageState } from "./support/accounts";

/**
 * Definition of done: every width the store is designed for, with no sideways
 * scrolling and nothing in the console.
 */
const WIDTHS = [360, 768, 1280, 1920] as const;

test("home remains usable with 200% text on a narrow screen", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "200%";
  });
  await expect(page.getByRole("button", { name: /^Cart/ })).toBeVisible();
  await expect(page.getByRole("link", { name: "Shop all pieces", exact: true })).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
  ).toBeLessThanOrEqual(0);
});

async function check(page: Page, path: string) {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));

  await page.goto(path);
  await page.waitForLoadState("networkidle");
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow, `${path} scrolls sideways by ${overflow}px`).toBeLessThanOrEqual(0);
  expect(errors, `console errors on ${path}`).toEqual([]);
}

const groups = [
  {
    who: "guest",
    state: undefined,
    paths: ["/", "/shop", "/products/everyday-mug", "/journal", "/search?q=mug"],
  },
  { who: "customer", state: storageState("customer"), paths: ["/account", "/account/orders", "/wishlist"] },
  {
    who: "admin",
    state: storageState("admin"),
    paths: [
      "/admin",
      "/admin/orders",
      "/admin/products",
      "/admin/inventory",
      "/admin/customers",
      "/admin/analytics",
    ],
  },
];

for (const group of groups) {
  test.describe(`layout: ${group.who}`, () => {
    if (group.state) test.use({ storageState: group.state });

    for (const width of WIDTHS) {
      test(`${width}px`, async ({ page }) => {
        test.setTimeout(120_000);
        await page.setViewportSize({ width, height: 900 });
        for (const path of group.paths) await check(page, path);
      });
    }
  });
}
