import { describe, expect, it } from "vitest";

import { adminBreadcrumbs } from "./admin-nav";

const labels = (pathname: string) => adminBreadcrumbs(pathname).map((crumb) => crumb.label);

describe("adminBreadcrumbs", () => {
  it("names sections from the navigation", () => {
    expect(labels("/admin")).toEqual(["Dashboard"]);
    expect(labels("/admin/discounts/new")).toEqual(["Dashboard", "Discounts", "New"]);
  });

  it("names a record by what the page is, and keeps readable order numbers", () => {
    expect(labels("/admin/customers/3566978e-cf1d-4943-9a56-5474acf359a7")).toEqual([
      "Dashboard",
      "Customers",
      "Customer",
    ]);
    expect(labels("/admin/discounts/9cadcbb6-b6bd-477a-9551-935b0cbe2c75")).toEqual([
      "Dashboard",
      "Discounts",
      "Edit",
    ]);
    expect(labels("/admin/orders/NC-10234")).toEqual(["Dashboard", "Orders", "NC-10234"]);
  });

  it("names the settings pages", () => {
    expect(labels("/admin/settings/team")).toEqual(["Dashboard", "Settings", "Team"]);
    expect(labels("/admin/settings/audit")).toEqual(["Dashboard", "Settings", "Audit log"]);
    expect(adminBreadcrumbs("/admin/settings/audit").at(-1)?.href).toBe("/admin/settings/audit");
  });
});
