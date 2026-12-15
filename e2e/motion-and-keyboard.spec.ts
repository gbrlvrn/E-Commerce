import { expect, test } from "@playwright/test";

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("the hero fades instead of sliding, and the photo doesn't zoom", async ({ page }) => {
    await page.goto("/");
    const line = page.locator(".hero-line").first();
    await expect(line).toBeVisible();
    const lineAnimation = await line.evaluate((el) => getComputedStyle(el).animationName);
    expect(lineAnimation).toBe("fade-in");
    const settle = await page
      .locator(".hero-settle")
      .first()
      .evaluate((el) => getComputedStyle(el).animationName);
    expect(settle).toBe("none");
  });

  test("Lenis smooth scrolling stays off", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html.lenis")).toHaveCount(0);
  });
});

test("with motion allowed, Lenis is on (so the check above means something)", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html.lenis")).toHaveCount(1);
});

test.describe("keyboard", () => {
  test("the first Tab reaches the skip link, which moves focus to the content", async ({ page }) => {
    await page.goto("/shop");
    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: "Skip to content" });
    await expect(skip).toBeFocused();
    await expect(skip).toBeInViewport();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#main$/);
  });

  test("the cart drawer opens, traps focus and closes with Escape", async ({ page }) => {
    await page.goto("/products/everyday-mug");
    const cart = page.getByRole("button", { name: /^Cart/ });
    await cart.focus();
    await page.keyboard.press("Enter");
    const drawer = page.getByRole("dialog");
    await expect(drawer).toBeVisible();
    for (let i = 0; i < 8; i++) {
      await page.keyboard.press("Tab");
      expect(await drawer.evaluate((el) => el.contains(document.activeElement))).toBe(true);
    }
    await page.keyboard.press("Escape");
    await expect(drawer).toBeHidden();
    await expect(cart).toBeFocused();
  });
});
