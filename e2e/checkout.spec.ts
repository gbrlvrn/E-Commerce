import { expect, test } from "@playwright/test";
import Stripe from "stripe";

import { storageState } from "./support/accounts";
import { FAKE_STRIPE_PORT, STRIPE_TEST_WEBHOOK_SECRET } from "./support/env";

/** Signs an event the way Stripe does, with the webhook secret the app was started with. */
function signedEvent(session: Record<string, unknown>) {
  const payload = JSON.stringify({
    id: `evt_e2e_${Date.now()}`,
    object: "event",
    type: "checkout.session.completed",
    api_version: Stripe.API_VERSION,
    created: Math.floor(Date.now() / 1000),
    data: { object: session },
  });
  const header = new Stripe("sk_test_unused").webhooks.generateTestHeaderString({
    payload,
    secret: STRIPE_TEST_WEBHOOK_SECRET,
  });
  return { payload, header };
}

test.describe("checkout", () => {
  test.use({ storageState: storageState("customer") });

  test("pay → webhook → order in the account and the admin", async ({ page, browser, request }) => {
    await page.goto("/products/everyday-mug");
    await page.getByRole("button", { name: "Add to cart" }).click();
    await expect(page.getByRole("dialog").getByText("Everyday Mug").first()).toBeVisible();
    await page.getByRole("dialog").getByRole("link", { name: "Check out" }).click();

    await expect(page).toHaveURL(/\/checkout$/);
    await page.getByRole("button", { name: "Continue to payment" }).click();

    // The fake stands in for Stripe's hosted page, where a customer would pay with 4242 4242 4242 4242.
    await expect(page).toHaveURL(new RegExp(`localhost:${FAKE_STRIPE_PORT}/pay/cs_test_`));
    const sessionId = new URL(page.url()).pathname.split("/").pop() ?? "";
    await page.getByRole("button", { name: /^Pay/ }).click();
    await expect(page.getByRole("heading", { name: "Payment complete" })).toBeVisible();

    // Stripe would now call the webhook. An unsigned call is refused; a signed one creates the order.
    const session = (await (
      await request.get(`http://localhost:${FAKE_STRIPE_PORT}/__sessions/${sessionId}`)
    ).json()) as Record<string, unknown>;
    const forged = await request.post("/api/webhooks/stripe", {
      data: JSON.stringify({ type: "checkout.session.completed", data: { object: session } }),
      headers: { "content-type": "application/json", "stripe-signature": "t=1,v1=forged" },
    });
    expect(forged.status()).toBe(400);

    const { payload, header } = signedEvent(session);
    const delivered = await request.post("/api/webhooks/stripe", {
      data: payload,
      headers: { "content-type": "application/json", "stripe-signature": header },
    });
    expect(delivered.status()).toBe(200);

    // Back from Stripe: the success page finds the order the webhook made.
    await page.goto(String(session.success_url));
    await expect(page.getByText("Thank you. Your order is in.")).toBeVisible();
    const orderNumber = (await page.locator("strong", { hasText: /^NC-\d+$/ }).textContent()) ?? "";
    expect(orderNumber).toMatch(/^NC-\d+$/);

    await page.getByRole("link", { name: "View order" }).click();
    await expect(page.getByRole("heading", { name: new RegExp(orderNumber) })).toBeVisible();
    await expect(page.getByText("Everyday Mug").first()).toBeVisible();

    const admin = await browser.newContext({ storageState: storageState("admin") });
    const adminPage = await admin.newPage();
    await adminPage.goto(`/admin/orders?q=${orderNumber}`);
    await adminPage.getByRole("link", { name: orderNumber }).click();
    await expect(adminPage.getByRole("heading", { name: new RegExp(orderNumber) })).toBeVisible();
    await expect(adminPage.getByText("Paid").first()).toBeVisible();
    await admin.close();
  });
});
