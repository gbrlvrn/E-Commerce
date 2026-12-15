import { expect, test } from "@playwright/test";

import { demoAccounts, storageState } from "./support/accounts";

test.describe("signed out", () => {
  test("account pages send you to sign in, then back", async ({ page }) => {
    await page.goto("/account/orders");
    await expect(page).toHaveURL(/\/login\?next=%2Faccount%2Forders/);
  });

  test("a wrong password is refused without saying which part was wrong", async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("textbox", { name: "Email" }).fill(demoAccounts.customer.email);
    await page.getByRole("textbox", { name: "Password" }).fill("not-the-password");
    await page.getByRole("textbox", { name: "Password" }).press("Enter");
    // Names neither field, so it can't be used to find out which emails have accounts.
    await expect(
      page.getByRole("alert").filter({ hasText: "That email and password don’t match" }),
    ).toBeVisible();
    await expect(page).toHaveURL(/\/login/);
  });

  test("the admin is closed", async ({ page }) => {
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/login\?next=%2Fadmin/);
  });
});

test.describe("customer", () => {
  test.use({ storageState: storageState("customer") });

  test("can't open the admin", async ({ page }) => {
    // The proxy answers 403 while the 5-minute session cache is fresh; after that the admin
    // layout's own check (the authoritative one) renders the same page inside a stream.
    await page.goto("/admin");
    await expect(page.getByRole("heading", { name: "This area is for the Nord & Clay team" })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Admin sections" })).toHaveCount(0);
  });

  test("sees their own orders", async ({ page }) => {
    await page.goto("/account/orders");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("link", { name: /NC-\d+/ }).first()).toBeVisible();
  });
});

test.describe("staff", () => {
  test.use({ storageState: storageState("staff") });

  test("works in the admin but not in admin-only settings", async ({ page }) => {
    await page.goto("/admin/orders");
    await expect(page.getByRole("heading", { name: "Orders" })).toBeVisible();
    await page.goto("/admin/settings");
    await expect(page).toHaveURL(/\/admin\/no-access/);
  });
});

test.describe("admin", () => {
  test.use({ storageState: storageState("admin") });

  test("opens settings", async ({ page }) => {
    await page.goto("/admin/settings");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page).toHaveURL(/\/admin\/settings$/);
  });
});
