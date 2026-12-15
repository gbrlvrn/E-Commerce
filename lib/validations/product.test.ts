import { describe, expect, it } from "vitest";

import { type ProductFormValues, productSchema, slugify } from "./product";

const image = {
  url: "https://example.com/a.jpg",
  alt: "A grey mug",
  width: 1200,
  height: 1200,
  blurDataUrl: null,
};

function product(overrides: Partial<ProductFormValues> = {}): ProductFormValues {
  return {
    name: "Stoneware Mug",
    slug: "stoneware-mug",
    summary: "A wheel-thrown mug",
    description: "Thrown by hand.\nGlazed in small batches.",
    materials: "Stoneware",
    care: "Dishwasher safe",
    dimensions: "9 cm tall",
    material: "Stoneware",
    status: "DRAFT",
    featured: false,
    seoTitle: "",
    seoDescription: "",
    collectionIds: [],
    options: [{ name: "Glaze", values: "Ash, Moss" }],
    variants: [
      {
        options: { Glaze: "Ash" },
        sku: "nc-mug-ash",
        price: "1,250",
        compareAt: "",
        stock: "4",
        lowStockThreshold: "5",
      },
      {
        options: { Glaze: "Moss" },
        sku: "NC-MUG-MOS",
        price: "1250.50",
        compareAt: "1500",
        stock: "0",
        lowStockThreshold: "5",
      },
    ],
    images: [image],
    ...overrides,
  };
}

describe("productSchema", () => {
  it("normalizes money, SKUs and optional SEO fields", () => {
    const parsed = productSchema.parse(product());
    expect(parsed.variants.map((variant) => [variant.sku, variant.price, variant.compareAt])).toEqual([
      ["NC-MUG-ASH", 125_000, null],
      ["NC-MUG-MOS", 125_050, 150_000],
    ]);
    expect(parsed.options[0]?.values).toEqual(["Ash", "Moss"]);
    expect(parsed.seoTitle).toBeNull();
  });

  it("enforces the spec's field rules", () => {
    const issues = (values: ProductFormValues) =>
      productSchema.safeParse(values).error?.issues.map((issue) => issue.path.join(".")) ?? [];

    expect(issues(product({ name: "M" }))).toContain("name");
    expect(issues(product({ slug: "Stoneware Mug" }))).toContain("slug");
    expect(issues(product({ images: [] }))).toContain("images");
    expect(issues(product({ images: [{ ...image, alt: "  " }] }))).toContain("images.0.alt");
    expect(issues(product({ images: [{ ...image, width: 640 }] }))).toContain("images.0.width");

    const [ash, moss] = product().variants;
    if (!ash || !moss) throw new Error("fixture");
    expect(issues(product({ variants: [{ ...ash, price: "0" }, moss] }))).toContain("variants.0.price");
    expect(issues(product({ variants: [{ ...ash, compareAt: "1250" }, moss] }))).toContain(
      "variants.0.compareAt",
    );
    expect(issues(product({ variants: [{ ...ash, stock: "-1" }, moss] }))).toContain("variants.0.stock");
    expect(issues(product({ variants: [ash, { ...moss, sku: "NC-MUG-ASH" }] }))).toContain("variants.1.sku");
  });

  it("requires the variants to match the option matrix", () => {
    const [ash] = product().variants;
    if (!ash) throw new Error("fixture");
    expect(productSchema.safeParse(product({ variants: [ash] })).success).toBe(false);
    expect(
      productSchema.safeParse(product({ options: [], variants: [{ ...ash, options: {} }] })).success,
    ).toBe(true);
  });
});

describe("slugify", () => {
  it("makes kebab-case slugs", () => {
    expect(slugify("Linen Napkins (Set of 4)")).toBe("linen-napkins-set-of-4");
    expect(slugify("  Café & Bowl  ")).toBe("cafe-and-bowl");
    expect(slugify("!!!")).toBe("");
  });
});
