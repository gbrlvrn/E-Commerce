"use server";

import { and, asc, eq, inArray, isNull, ne, sql } from "drizzle-orm";
import { revalidatePath, revalidateTag } from "next/cache";

import { db, type Transaction } from "@/db/client";
import { inventoryAdjustments, productCollections, productImages, products, variants } from "@/db/schema";
import type { CurrentUser } from "@/lib/auth/session";
import { fail, ok, pathErrorsFrom, type FieldErrors, type Result } from "@/lib/result";
import {
  type ProductFormValues,
  type ProductInput,
  productSchema,
  productStatusChangeSchema,
  slugSchema,
} from "@/lib/validations/product";

import { catalogTags } from "../../catalog/cache";
import { recordAudit } from "../audit";
import { auditDiff } from "../diff";
import { adminActor } from "../guard";
import { slugInUse } from "./queries";
import { variantTitle } from "./variant-matrix";

const CHECK_FIELDS = "Check the highlighted fields.";

/** Thrown inside the transaction to roll back and report a field error. */
class FieldConflict extends Error {
  constructor(readonly fieldErrors: FieldErrors) {
    super("field conflict");
  }
}

/** Creates a product, or updates one when `id` is given. */
export async function saveProduct(
  values: ProductFormValues,
  id?: string,
): Promise<Result<{ id: string; slug: string }>> {
  const actor = await adminActor("products:write");
  if (actor.error !== undefined) return fail(actor.error);

  const parsed = productSchema.safeParse(values);
  if (!parsed.success) {
    const fieldErrors = pathErrorsFrom(parsed.error.issues);
    const rootIssue = parsed.error.issues.find((issue) => issue.path.length === 0);
    return fail(rootIssue?.message ?? CHECK_FIELDS, fieldErrors);
  }
  const input = parsed.data;
  if (await slugInUse(input.slug, id)) {
    return fail(CHECK_FIELDS, { slug: ["Another product already uses this URL. Choose a different slug."] });
  }

  try {
    const saved = await db.transaction((tx) => writeProduct(tx, actor.user, input, id));
    if (!saved) return fail("This product no longer exists. It may have been deleted.");
    revalidateTag(catalogTags.catalog, "max");
    for (const slug of new Set([saved.slug, saved.previousSlug].filter((s): s is string => Boolean(s)))) {
      revalidateTag(catalogTags.product(slug), "max");
    }
    revalidatePath("/admin/products");
    return ok({ id: saved.id, slug: saved.slug });
  } catch (error) {
    if (error instanceof FieldConflict) return fail(CHECK_FIELDS, error.fieldErrors);
    throw error;
  }
}

type ProductColumns = Pick<
  typeof products.$inferSelect,
  | "name"
  | "slug"
  | "summary"
  | "description"
  | "materials"
  | "care"
  | "dimensions"
  | "material"
  | "status"
  | "featured"
  | "seoTitle"
  | "seoDescription"
>;

/** The editable columns, from either the form input or a stored row (for the audit "before"). */
function productColumns(input: ProductInput | typeof products.$inferSelect): ProductColumns {
  return {
    name: input.name,
    slug: input.slug,
    summary: input.summary,
    description: input.description,
    materials: input.materials,
    care: input.care,
    dimensions: input.dimensions,
    material: input.material,
    status: input.status,
    featured: input.featured,
    seoTitle: input.seoTitle,
    seoDescription: input.seoDescription,
  };
}

/** The audited shape of a product: scalar fields plus a compact view of its variants, images and collections. */
function auditShape(
  fields: ProductColumns,
  variantRows: {
    sku: string;
    title: string;
    priceCents: number;
    compareAtCents: number | null;
    lowStockThreshold: number;
  }[],
  imageUrls: string[],
  collectionIds: string[],
): Record<string, unknown> {
  return {
    ...fields,
    variants: variantRows.map(
      (v) => `${v.sku} (${v.title}) ${v.priceCents}/${v.compareAtCents ?? "-"} low≤${v.lowStockThreshold}`,
    ),
    images: imageUrls,
    collections: [...collectionIds].sort(),
  };
}

async function writeProduct(
  tx: Transaction,
  actor: CurrentUser,
  input: ProductInput,
  id: string | undefined,
) {
  const names = input.options.map((option) => option.name);
  let before: Record<string, unknown> | null = null;
  let previousSlug: string | null = null;
  let productId: string;

  if (id) {
    const [current] = await tx
      .select()
      .from(products)
      .where(and(eq(products.id, id), isNull(products.deletedAt)))
      .for("update");
    if (!current) return null;
    previousSlug = current.slug;
    const [oldVariants, oldImages, oldCollections] = await Promise.all([
      tx
        .select()
        .from(variants)
        .where(and(eq(variants.productId, id), isNull(variants.deletedAt)))
        .orderBy(asc(variants.position)),
      tx
        .select({ url: productImages.url })
        .from(productImages)
        .where(eq(productImages.productId, id))
        .orderBy(asc(productImages.position)),
      tx
        .select({ id: productCollections.collectionId })
        .from(productCollections)
        .where(eq(productCollections.productId, id)),
    ]);
    before = auditShape(
      productColumns(current),
      oldVariants,
      oldImages.map((image) => image.url),
      oldCollections.map((row) => row.id),
    );
    await tx
      .update(products)
      .set({
        ...productColumns(input),
        publishedAt: input.status === "PUBLISHED" ? (current.publishedAt ?? new Date()) : current.publishedAt,
      })
      .where(eq(products.id, id));
    productId = id;
  } else {
    const [created] = await tx
      .insert(products)
      .values({ ...productColumns(input), publishedAt: input.status === "PUBLISHED" ? new Date() : null })
      .returning({ id: products.id });
    if (!created) throw new Error("Product insert returned no row");
    productId = created.id;
  }

  // SKUs are unique across the whole catalog, deleted variants included.
  const skus = input.variants.map((variant) => variant.sku);
  const owners = await tx
    .select({ sku: variants.sku, productId: variants.productId })
    .from(variants)
    .where(inArray(variants.sku, skus));
  const conflicts: FieldErrors = {};
  input.variants.forEach((variant, index) => {
    if (owners.some((row) => row.sku === variant.sku && row.productId !== productId)) {
      conflicts[`variants.${index}.sku`] = ["Another product already uses this SKU."];
    }
  });
  if (Object.keys(conflicts).length > 0) throw new FieldConflict(conflicts);

  const existing = await tx.select().from(variants).where(eq(variants.productId, productId));
  const existingById = new Map(existing.map((row) => [row.id, row]));

  // Match every row to a stored variant first: by id, or for a new row by SKU, so a
  // variant whose options were renamed (or one that was removed earlier) keeps its
  // id, stock and history instead of being duplicated.
  const claimed = new Set(
    input.variants.flatMap((variant) => (variant.variantId ? [variant.variantId] : [])),
  );
  const targets = input.variants.map((variant) => {
    if (variant.variantId) {
      const target = existingById.get(variant.variantId);
      if (!target)
        throw new FieldConflict({ variants: ["A variant changed while you were editing. Reload the page."] });
      return target;
    }
    const reused = existing.find((row) => row.sku === variant.sku && !claimed.has(row.id));
    if (reused) claimed.add(reused.id);
    return reused;
  });

  // Two rows may swap SKUs: park the matched variants on temporary SKUs so the
  // unique index never sees a half-applied swap.
  const parked = targets.flatMap((target) => (target ? [target.id] : []));
  if (parked.length > 0) {
    await tx
      .update(variants)
      .set({ sku: sql`${variants.sku} || '~' || ${variants.id}` })
      .where(inArray(variants.id, parked));
  }

  const keptIds = new Set<string>();
  for (const [position, variant] of input.variants.entries()) {
    const columns = {
      sku: variant.sku,
      title: variantTitle(variant.options, names),
      options: Object.fromEntries(names.map((name) => [name, variant.options[name] ?? ""])),
      priceCents: variant.price,
      compareAtCents: variant.compareAt,
      lowStockThreshold: variant.lowStockThreshold,
      position,
      deletedAt: null,
    };
    const target = targets[position];
    if (target) {
      await tx.update(variants).set(columns).where(eq(variants.id, target.id));
      keptIds.add(target.id);
      continue;
    }
    const [created] = await tx
      .insert(variants)
      .values({ ...columns, productId, stock: variant.stock })
      .returning({ id: variants.id });
    if (!created) throw new Error("Variant insert returned no row");
    keptIds.add(created.id);
    if (variant.stock > 0) {
      await tx.insert(inventoryAdjustments).values({
        variantId: created.id,
        delta: variant.stock,
        stockAfter: variant.stock,
        reason: "INITIAL",
        actorId: actor.id,
      });
    }
  }

  // Removed variants are soft-deleted: past orders and the stock ledger still point at them.
  const removed = existing
    .filter((row) => row.deletedAt === null && !keptIds.has(row.id))
    .map((row) => row.id);
  if (removed.length > 0) {
    await tx.update(variants).set({ deletedAt: new Date() }).where(inArray(variants.id, removed));
  }

  // Images are rewritten in the new order; an image that stays keeps its link to a variant.
  const oldImages = await tx
    .select({ url: productImages.url, variantId: productImages.variantId })
    .from(productImages)
    .where(eq(productImages.productId, productId));
  const variantFor = new Map(oldImages.map((image) => [image.url, image.variantId]));
  await tx.delete(productImages).where(eq(productImages.productId, productId));
  await tx.insert(productImages).values(
    input.images.map((image, position) => {
      const linked = variantFor.get(image.url) ?? null;
      return {
        productId,
        url: image.url,
        alt: image.alt,
        width: image.width,
        height: image.height,
        blurDataUrl: image.blurDataUrl,
        position,
        variantId: linked && keptIds.has(linked) ? linked : null,
      };
    }),
  );

  await tx.delete(productCollections).where(eq(productCollections.productId, productId));
  if (input.collectionIds.length > 0) {
    await tx
      .insert(productCollections)
      .values(input.collectionIds.map((collectionId, position) => ({ productId, collectionId, position })));
  }

  const savedVariants = await tx
    .select()
    .from(variants)
    .where(and(eq(variants.productId, productId), isNull(variants.deletedAt)))
    .orderBy(asc(variants.position));
  const after = auditShape(
    productColumns(input),
    savedVariants,
    input.images.map((image) => image.url),
    input.collectionIds,
  );
  const diff = before ? auditDiff(before, after) : { before: null, after };
  if (diff) {
    await recordAudit(tx, actor, [
      {
        action: before ? "product.updated" : "product.created",
        entityType: "product",
        entityId: productId,
        before: diff.before,
        after: diff.after,
      },
    ]);
  }
  return { id: productId, slug: input.slug, previousSlug };
}

/** Publish, unpublish (draft) or archive several products from the list. */
export async function setProductsStatus(input: {
  ids: string[];
  status: ProductInput["status"];
}): Promise<Result<{ changed: number }>> {
  const actor = await adminActor("products:write");
  if (actor.error !== undefined) return fail(actor.error);
  const parsed = productStatusChangeSchema.safeParse(input);
  if (!parsed.success) return fail("Choose at least one product.");
  const { ids, status } = parsed.data;

  const changed = await db.transaction(async (tx) => {
    const rows = await tx
      .select({
        id: products.id,
        name: products.name,
        slug: products.slug,
        status: products.status,
        publishedAt: products.publishedAt,
        images: sql<number>`(select count(*)::int from ${productImages} pi where pi.product_id = "products"."id")`,
        variants: sql<number>`(
          select count(*)::int from ${variants} v where v.product_id = "products"."id" and v.deleted_at is null
        )`,
      })
      .from(products)
      .where(and(inArray(products.id, ids), isNull(products.deletedAt), ne(products.status, status)))
      .for("update", { of: products });
    if (status === "PUBLISHED") {
      const incomplete = rows.filter((row) => row.images === 0 || row.variants === 0);
      if (incomplete.length > 0) {
        return {
          error: `Add an image and a variant before publishing: ${incomplete.map((row) => row.name).join(", ")}.`,
        };
      }
    }
    for (const row of rows) {
      await tx
        .update(products)
        .set({
          status,
          publishedAt: status === "PUBLISHED" ? (row.publishedAt ?? new Date()) : row.publishedAt,
        })
        .where(eq(products.id, row.id));
    }
    if (rows.length > 0) {
      await recordAudit(
        tx,
        actor.user,
        rows.map((row) => ({
          action: "product.status_changed",
          entityType: "product" as const,
          entityId: row.id,
          before: { status: row.status },
          after: { status },
        })),
      );
    }
    return { rows };
  });
  if (changed.error !== undefined) return fail(changed.error);

  revalidateTag(catalogTags.catalog, "max");
  for (const row of changed.rows) revalidateTag(catalogTags.product(row.slug), "max");
  revalidatePath("/admin/products");
  return ok({ changed: changed.rows.length });
}

/** Live slug check for the form; the save re-checks inside its own request. */
export async function checkSlug(slug: string, exceptId?: string): Promise<Result<{ available: boolean }>> {
  const actor = await adminActor("products:write");
  if (actor.error !== undefined) return fail(actor.error);
  const parsed = slugSchema.safeParse(slug);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Check the slug.");
  return ok({ available: !(await slugInUse(parsed.data, exceptId)) });
}
