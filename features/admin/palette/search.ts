import "server-only";

import { and, desc, eq, ilike, isNull, or } from "drizzle-orm";

import { db } from "@/db/client";
import { orders, products, users, variants } from "@/db/schema";
import type { OrderStatus, ProductStatus } from "@/db/schema/enums";
import { can, type Role } from "@/lib/auth/permissions";

import { likePattern } from "../table/params";

export const PALETTE_LIMIT = 5;
export const PALETTE_MIN_QUERY = 2;

export interface PaletteResults {
  orders: { number: string; email: string; status: OrderStatus; totalCents: number }[];
  customers: { id: string; name: string; email: string }[];
  products: { id: string; name: string; status: ProductStatus }[];
}

/** Searches what this role may read. A section the role can't see comes back empty. */
export async function searchPalette(rawQuery: string, role: Role): Promise<PaletteResults> {
  const query = rawQuery.trim().slice(0, 80);
  if (query.length < PALETTE_MIN_QUERY) return { orders: [], customers: [], products: [] };
  const pattern = likePattern(query);

  const [orderRows, customerRows, productRows] = await Promise.all([
    can(role, "orders:read")
      ? db
          .select({
            number: orders.number,
            email: orders.email,
            status: orders.status,
            totalCents: orders.totalCents,
          })
          .from(orders)
          .where(or(ilike(orders.number, pattern), ilike(orders.email, pattern)))
          .orderBy(desc(orders.createdAt))
          .limit(PALETTE_LIMIT)
      : [],
    can(role, "customers:read")
      ? db
          .select({ id: users.id, name: users.name, email: users.email })
          .from(users)
          .where(
            and(
              eq(users.role, "CUSTOMER"),
              isNull(users.deletedAt),
              or(ilike(users.name, pattern), ilike(users.email, pattern)),
            ),
          )
          .orderBy(users.name)
          .limit(PALETTE_LIMIT)
      : [],
    can(role, "products:read")
      ? db
          .selectDistinct({ id: products.id, name: products.name, status: products.status })
          .from(products)
          .leftJoin(variants, eq(variants.productId, products.id))
          .where(
            and(isNull(products.deletedAt), or(ilike(products.name, pattern), ilike(variants.sku, pattern))),
          )
          .orderBy(products.name)
          .limit(PALETTE_LIMIT)
      : [],
  ]);

  return { orders: orderRows, customers: customerRows, products: productRows };
}
