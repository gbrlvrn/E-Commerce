import type { ProductFormValues } from "@/lib/validations/product";

import type { ProductForEdit } from "./queries";

const pesos = (cents: number): string => (cents / 100).toFixed(2);

export const emptyVariant = (
  options: Record<string, string> = {},
): ProductFormValues["variants"][number] => ({
  options,
  sku: "",
  price: "",
  compareAt: "",
  stock: "0",
  lowStockThreshold: "5",
});

export const emptyProduct: ProductFormValues = {
  name: "",
  slug: "",
  summary: "",
  description: "",
  materials: "",
  care: "",
  dimensions: "",
  material: "",
  status: "DRAFT",
  featured: false,
  seoTitle: "",
  seoDescription: "",
  collectionIds: [],
  options: [],
  variants: [emptyVariant()],
  images: [],
};

/** A stored product as the strings the form edits. Options are read back from the variants. */
export function toFormValues({
  product,
  variants,
  images,
  collectionIds,
}: ProductForEdit): ProductFormValues {
  const options: { name: string; values: string[] }[] = [];
  for (const variant of variants) {
    for (const [name, value] of Object.entries(variant.options)) {
      let option = options.find((candidate) => candidate.name === name);
      if (!option) {
        option = { name, values: [] };
        options.push(option);
      }
      if (!option.values.includes(value)) option.values.push(value);
    }
  }
  return {
    name: product.name,
    slug: product.slug,
    summary: product.summary,
    description: product.description,
    materials: product.materials,
    care: product.care,
    dimensions: product.dimensions,
    material: product.material,
    status: product.status,
    featured: product.featured,
    seoTitle: product.seoTitle ?? "",
    seoDescription: product.seoDescription ?? "",
    collectionIds,
    options: options.map((option) => ({ name: option.name, values: option.values.join(", ") })),
    variants: variants.map((variant) => ({
      variantId: variant.id,
      options: variant.options,
      sku: variant.sku,
      price: pesos(variant.priceCents),
      compareAt: variant.compareAtCents === null ? "" : pesos(variant.compareAtCents),
      stock: String(variant.stock),
      lowStockThreshold: String(variant.lowStockThreshold),
    })),
    images: images.map((image) => ({
      url: image.url,
      alt: image.alt,
      width: image.width,
      height: image.height,
      blurDataUrl: image.blurDataUrl,
    })),
  };
}
