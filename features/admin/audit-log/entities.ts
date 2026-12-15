/** The areas the audit log records, for its filter. Shared with the client table. */
export const AUDIT_ENTITIES = [
  "order",
  "product",
  "variant",
  "inventory",
  "media",
  "customer",
  "discount",
  "review",
  "settings",
  "user",
  "invitation",
  "saved_view",
] as const;
export type AuditEntity = (typeof AUDIT_ENTITIES)[number];

export const AUDIT_ENTITY_LABELS: Record<AuditEntity, string> = {
  order: "Orders",
  product: "Products",
  variant: "Variants",
  inventory: "Inventory",
  media: "Media",
  customer: "Customers",
  discount: "Discounts",
  review: "Reviews",
  settings: "Settings",
  user: "Team",
  invitation: "Invitations",
  saved_view: "Saved views",
};
