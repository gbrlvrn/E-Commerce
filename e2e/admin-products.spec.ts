import { expect, test } from "@playwright/test";
import sharp from "sharp";

import { storageState } from "./support/accounts";

test.use({ storageState: storageState("admin") });

/** A plain 1000×1000 PNG: big enough for the upload rules (800px minimum), made on the fly. */
async function photo(): Promise<Buffer> {
  return sharp({ create: { width: 1000, height: 1000, channels: 3, background: { r: 196, g: 164, b: 132 } } })
    .png()
    .toBuffer();
}

test("create a product, then edit it", async ({ page }) => {
  // Upload processing (sharp) plus two full saves: slower than the other tests.
  test.setTimeout(120_000);
  const name = `E2E Test Vase ${Date.now().toString(36)}`;

  await page.goto("/admin/products/new");
  await page.getByRole("textbox", { name: "Name", exact: true }).fill(name);
  await page.getByLabel("Summary").fill("A test vase made by the end-to-end suite.");
  await page
    .getByRole("textbox", { name: "Description", exact: true })
    .fill("Thrown, trimmed and glazed by a robot that never existed.");
  await page.getByLabel("Primary material").fill("Stoneware");
  await page.getByLabel("Dimensions").fill("18 cm tall, 9 cm across");
  await page.getByLabel("Materials").fill("Stoneware, food-safe glaze.");
  await page.getByLabel("Care").fill("Hand wash.");

  // With no options there is one variant, "Default".
  await page.getByRole("textbox", { name: "Price for Default, in pesos", exact: true }).fill("1250");
  await page.getByRole("textbox", { name: "Opening stock for Default" }).fill("5");

  await page.locator('input[type="file"]').setInputFiles({
    name: "vase.png",
    mimeType: "image/png",
    buffer: await photo(),
  });
  await page.getByLabel("Alt text for image 1").fill("A test vase on a plain background");

  await page.getByRole("button", { name: "Create product" }).click();
  await expect(page).toHaveURL(/\/admin\/products\/[0-9a-f-]{36}$/);
  await expect(page.getByRole("textbox", { name: "Name", exact: true })).toHaveValue(name);

  const renamed = `${name} (edited)`;
  await page.getByRole("textbox", { name: "Name", exact: true }).fill(renamed);
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText("Product saved")).toBeVisible();
  await expect(page.getByRole("heading", { level: 1, name: renamed })).toBeVisible();

  await page.goto(`/admin/products?q=${encodeURIComponent("E2E Test Vase")}`);
  await expect(page.getByRole("link", { name: renamed })).toBeVisible();
});
