import { describe, expect, it } from "vitest";

import { auditChanges, auditRecordHref } from "./links";

describe("auditRecordHref", () => {
  it("links records that have an admin page", () => {
    expect(auditRecordHref("order", "NC-10234")).toBe("/admin/orders/NC-10234");
    expect(auditRecordHref("inventory", "NC-BUD-ASH")).toBe("/admin/inventory?q=NC-BUD-ASH");
    expect(auditRecordHref("review", "x")).toBeNull();
  });
});

describe("auditChanges", () => {
  it("pairs before and after values per field and shortens long ones", () => {
    expect(auditChanges({ status: "PAID" }, { status: "SHIPPED", note: "x".repeat(100) })).toEqual([
      { field: "status", from: "PAID", to: "SHIPPED" },
      { field: "note", from: null, to: `${"x".repeat(79)}…` },
    ]);
    expect(auditChanges(null, { active: false })).toEqual([{ field: "active", from: null, to: "false" }]);
  });

  it("shows a value kept on both sides once, as context", () => {
    expect(auditChanges({ email: "a@b.co", role: "STAFF" }, { email: "a@b.co", role: "ADMIN" })).toEqual([
      { field: "email", from: null, to: "a@b.co" },
      { field: "role", from: "STAFF", to: "ADMIN" },
    ]);
  });
});
