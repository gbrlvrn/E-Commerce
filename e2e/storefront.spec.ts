import { expect, test } from "@playwright/test";

test.describe("browsing as a guest", () => {
  test("collection tabs change the catalog preview and support keyboard navigation", async ({ page }) => {
    await page.goto("/");
    const tabs = page.getByRole("tablist", { name: "Choose a collection" });
    const linen = tabs.getByRole("tab", { name: "Linen" });
    await linen.click();
    await expect(linen).toHaveAttribute("aria-selected", "true");
    const panel = page.getByRole("tabpanel", { name: "Linen" });
    await expect(panel.getByRole("heading", { name: "Linen", exact: true })).toBeVisible();
    await expect(panel.getByRole("link", { name: "Shop linen" })).toHaveAttribute("href", "/shop/linen");
    await expect(panel.getByRole("article").first()).toBeVisible();
    await linen.press("Home");
    await expect(tabs.getByRole("tab").first()).toHaveAttribute("aria-selected", "true");
    await expect(page).toHaveURL("/");
  });

  test("home → shop → product → cart", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Made slowly");

    await page.getByRole("link", { name: "Shop all pieces" }).click();
    await expect(page).toHaveURL(/\/shop$/);
    await page
      .getByRole("link", { name: /Everyday Mug/ })
      .first()
      .click();

    await expect(page.getByRole("heading", { level: 1, name: "Everyday Mug" })).toBeVisible();
    await page.getByRole("button", { name: "Increase quantity" }).click();
    await page.getByRole("button", { name: "Add to cart" }).click();

    const drawer = page.getByRole("dialog");
    await expect(drawer).toBeVisible();
    await expect(drawer.getByText("Everyday Mug").first()).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(drawer).toBeHidden();
    await expect(page.getByRole("button", { name: /Cart, 2 items/ })).toBeVisible();

    await page.goto("/cart");
    await expect(page.getByRole("main").getByRole("link", { name: "Everyday Mug" }).first()).toBeVisible();
    await expect(page.getByRole("link", { name: "Check out" })).toBeVisible();
  });

  test("search finds a product by name", async ({ page }) => {
    await page.goto("/search?q=mug");
    await expect(page.getByRole("link", { name: /Everyday Mug/ }).first()).toBeVisible();
  });

  test("an unknown product shows the 404, kept out of search engines", async ({ page }) => {
    // The first request for a slug that wasn't prerendered streams, so its status can be 200;
    // the noindex tag is what keeps it out of search results either way.
    await page.goto("/products/no-such-piece");
    await expect(page.getByRole("heading", { name: "This page has gone back to the kiln." })).toBeVisible();
    await expect(page.locator('meta[name="robots"][content*="noindex"]').first()).toBeAttached();
    await expect(page.getByRole("link", { name: "Browse the shop" })).toBeVisible();
  });

  test("an unknown address is a real 404", async ({ request }) => {
    const response = await request.get("/no-such-page");
    expect(response.status()).toBe(404);
  });
});
