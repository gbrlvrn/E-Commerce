import { describe, expect, it } from "vitest";

import { can, homeFor, PERMISSIONS, safeRedirectPath } from "./permissions";

describe("permission matrix", () => {
  it("gives customers no back-office permissions", () => {
    for (const permission of PERMISSIONS) expect(can("CUSTOMER", permission)).toBe(false);
  });

  it("gives admins every permission", () => {
    for (const permission of PERMISSIONS) expect(can("ADMIN", permission)).toBe(true);
  });

  it.each(["orders:refund", "settings:manage", "team:manage", "audit:read"] as const)(
    "keeps %s away from staff",
    (permission) => {
      expect(can("STAFF", permission)).toBe(false);
    },
  );

  it("lets staff run the shop day to day", () => {
    for (const permission of [
      "admin:access",
      "orders:update",
      "products:write",
      "inventory:adjust",
      "customers:write",
      "reviews:moderate",
    ] as const) {
      expect(can("STAFF", permission)).toBe(true);
    }
  });

  it("treats a missing role as no access", () => {
    expect(can(null, "admin:access")).toBe(false);
    expect(can(undefined, "orders:read")).toBe(false);
  });
});

describe("homeFor", () => {
  it("sends staff and admins to the back office and customers to their account", () => {
    expect(homeFor("ADMIN")).toBe("/admin");
    expect(homeFor("STAFF")).toBe("/admin");
    expect(homeFor("CUSTOMER")).toBe("/account");
  });
});

describe("safeRedirectPath", () => {
  it("keeps same-site paths", () => {
    expect(safeRedirectPath("/account/orders?page=2", "/")).toBe("/account/orders?page=2");
  });

  it.each(["https://evil.example", "//evil.example", "/\\evil.example", "account", "", null, undefined])(
    "rejects %s",
    (next) => {
      expect(safeRedirectPath(next, "/fallback")).toBe("/fallback");
    },
  );
});
