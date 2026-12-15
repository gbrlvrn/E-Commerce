import { expect, test as setup } from "@playwright/test";

import { DEMO_PASSWORD, demoAccounts, type DemoRole, storageState } from "./support/accounts";

/** Signs in each seeded demo account through the real form once, for the other tests to reuse. */
for (const role of Object.keys(demoAccounts) as DemoRole[]) {
  setup(`sign in as ${role}`, async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("textbox", { name: "Email" }).fill(demoAccounts[role].email);
    await page.getByRole("textbox", { name: "Password" }).fill(DEMO_PASSWORD);
    await page.getByRole("textbox", { name: "Password" }).press("Enter");
    await expect(page).not.toHaveURL(/\/login/);
    await page.context().storageState({ path: storageState(role) });
  });
}
