import { type DiscountFormValues, toManilaInput } from "@/lib/validations/discount";

import type { DiscountForEdit } from "./queries";

export const emptyDiscount: DiscountFormValues = {
  code: "",
  description: "",
  type: "PERCENTAGE",
  value: "",
  scope: "ALL",
  collectionId: "",
  productId: "",
  minSubtotal: "",
  startsAt: "",
  endsAt: "",
  usageLimit: "",
  perCustomerLimit: "",
  active: true,
};

const pesos = (cents: number) => (cents / 100).toFixed(2);

export function toDiscountFormValues({ discount }: DiscountForEdit): DiscountFormValues {
  return {
    code: discount.code,
    description: discount.description,
    type: discount.type,
    value: discount.type === "PERCENTAGE" ? String(discount.value) : pesos(discount.value),
    scope: discount.scope,
    collectionId: discount.collectionId ?? "",
    productId: discount.productId ?? "",
    minSubtotal: discount.minSubtotalCents > 0 ? pesos(discount.minSubtotalCents) : "",
    startsAt: toManilaInput(discount.startsAt),
    endsAt: toManilaInput(discount.endsAt),
    usageLimit: discount.usageLimit === null ? "" : String(discount.usageLimit),
    perCustomerLimit: discount.perCustomerLimit === null ? "" : String(discount.perCustomerLimit),
    active: discount.active,
  };
}
