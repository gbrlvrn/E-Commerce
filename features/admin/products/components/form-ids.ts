"use client";

import { createContext, useContext } from "react";

/**
 * The id prefix for one product form's controls. Unique per form (from
 * useId), because Next keeps the previous page mounted but hidden for instant
 * back navigation: after "Create product" the new-product form and the edit
 * form are both in the document, and fixed ids made labels and error-summary
 * links point at the hidden one.
 */
export const ProductFormIdContext = createContext("product");

/** Field path ("variants.0.price") → its control's id. */
export function useProductControlId(): (path: string) => string {
  const prefix = useContext(ProductFormIdContext);
  return (path) => `${prefix}-${path.replaceAll(".", "-")}`;
}
