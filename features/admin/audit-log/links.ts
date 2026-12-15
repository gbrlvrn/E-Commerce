/** Where an audit entry's record lives in the admin, when it has a page of its own. */
export function auditRecordHref(entityType: string, entityId: string): string | null {
  const id = encodeURIComponent(entityId);
  switch (entityType) {
    case "order":
      return `/admin/orders/${id}`;
    case "product":
      return `/admin/products/${id}`;
    case "customer":
      return `/admin/customers/${id}`;
    case "discount":
      return `/admin/discounts/${id}`;
    case "inventory":
    case "variant":
      return `/admin/inventory?q=${id}`;
    default:
      return null;
  }
}

/**
 * One line per field: "status: PAID → SHIPPED". A field with the same value on
 * both sides (an email kept for context) is shown once. Values are shortened.
 */
export function auditChanges(
  before: Record<string, unknown> | null,
  after: Record<string, unknown> | null,
): { field: string; from: string | null; to: string | null }[] {
  // `from` is null for a context value, so it reads as a value rather than a change.
  const show = (value: unknown): string | null => {
    if (value === undefined) return null;
    const text = typeof value === "string" ? value : JSON.stringify(value);
    return text.length > 80 ? `${text.slice(0, 79)}…` : text;
  };
  const keys = new Set([...Object.keys(before ?? {}), ...Object.keys(after ?? {})]);
  return [...keys].map((field) => {
    const from = show(before?.[field]);
    const to = show(after?.[field]);
    return from !== null && from === to ? { field, from: null, to } : { field, from, to };
  });
}
