/**
 * Builds the whole demo store in memory: catalog, people, a year of orders,
 * inventory ledger, reviews and CRM data. Pure and deterministic for a given
 * seed and "now", so it can be unit tested without a database. db/seed/index.ts
 * writes the result.
 */

import type {
  addresses,
  auditLogs,
  collections,
  customerNotes,
  customerTags,
  discountRedemptions,
  discounts,
  inventoryAdjustments,
  newsletterSubscribers,
  orderEvents,
  orderItems,
  orders,
  productCollections,
  productImages,
  products,
  reviews,
  signInEvents,
  storeSettings,
  users,
  variants,
  wishlistItems,
} from "../schema/index.ts";
import type { AddressSnapshot } from "../schema/commerce.ts";
import type { InventoryReason, OrderStatus } from "../schema/enums.ts";
import { demoAccounts } from "../../lib/auth/demo.ts";
import { unsplashSource } from "../../lib/images/photos.ts";
import { collectionsData, productsData, type SeedProduct } from "./catalog-data.ts";
import { collectionPhotos, productPhotos } from "./photos-data.ts";
import { barangays, carriers, emailDomains, firstNames, lastNames, places, streets } from "./people-data.ts";
import { addDays, addMinutes, createRng, DAY_MS, type Rng } from "./random.ts";
import { bandFor, reviewTemplates } from "./reviews-data.ts";

type Row<T extends { $inferInsert: object }> = T["$inferInsert"];

export interface SeedOptions {
  seed: number;
  now: Date;
  /** Orders spread over the past year, excluding the demo customer's own. */
  orderCount?: number;
  customerCount?: number;
}

export interface SeedData {
  collections: Row<typeof collections>[];
  products: Row<typeof products>[];
  productCollections: Row<typeof productCollections>[];
  productImages: Row<typeof productImages>[];
  variants: Row<typeof variants>[];
  inventoryAdjustments: Row<typeof inventoryAdjustments>[];
  users: Row<typeof users>[];
  addresses: Row<typeof addresses>[];
  discounts: Row<typeof discounts>[];
  orders: Row<typeof orders>[];
  orderItems: Row<typeof orderItems>[];
  orderEvents: Row<typeof orderEvents>[];
  discountRedemptions: Row<typeof discountRedemptions>[];
  reviews: Row<typeof reviews>[];
  customerNotes: Row<typeof customerNotes>[];
  customerTags: Row<typeof customerTags>[];
  signInEvents: Row<typeof signInEvents>[];
  wishlistItems: Row<typeof wishlistItems>[];
  newsletterSubscribers: Row<typeof newsletterSubscribers>[];
  auditLogs: Row<typeof auditLogs>[];
  storeSettings: Row<typeof storeSettings>;
  demo: { adminId: string; staffId: string; customerId: string };
}

/* Store rules, also written to store_settings. */
export const FREE_SHIPPING_THRESHOLD_CENTS = 350_000;
export const FLAT_SHIPPING_CENTS = 15_000;
const VAT_RATE = 0.12;

/* Time helpers. Shoppers are in the Philippines (UTC+8, no daylight saving). */
const MANILA_OFFSET_MS = 8 * 60 * 60 * 1000;
const local = (date: Date) => new Date(date.getTime() + MANILA_OFFSET_MS);
export const manilaMonth = (date: Date) => local(date).getUTCMonth();

/** Relative order volume by calendar month: Christmas, Mother's Day (May) and Valentine's peaks. */
export const monthWeights = [0.8, 1.1, 0.85, 0.9, 1.5, 1.0, 0.8, 0.85, 0.95, 1.05, 1.4, 2.4] as const;

/** Evening-heavy, like most Philippine online shopping. Index is the hour in Manila. */
const hourWeights = [
  0.3, 0.15, 0.1, 0.1, 0.1, 0.2, 0.4, 0.7, 0.9, 1, 1, 1.1, 1.3, 1.1, 1, 1, 1, 1.1, 1.3, 1.6, 1.9, 2, 1.7, 0.9,
] as const;

export function dayWeight(day: Date, start: Date, end: Date): number {
  const localDay = local(day);
  const month = monthWeights[localDay.getUTCMonth()] ?? 1;
  // The shop grows over the year: later months are busier.
  const progress = (day.getTime() - start.getTime()) / Math.max(1, end.getTime() - start.getTime());
  const growth = 0.7 + 0.6 * progress;
  const weekday = localDay.getUTCDay();
  const weekend = weekday === 0 || weekday === 6 ? 1.15 : 1;
  // Paydays (15th and 30th) and the day after.
  const date = localDay.getUTCDate();
  const payday = [1, 15, 16, 30].includes(date) ? 1.25 : 1;
  return month * growth * weekend * payday;
}

function manilaMidnight(date: Date): Date {
  return new Date(Math.floor((date.getTime() + MANILA_OFFSET_MS) / DAY_MS) * DAY_MS - MANILA_OFFSET_MS);
}

/** A v4-shaped UUID drawn from the seeded generator, so ids are stable across runs. */
function uuid(rng: Rng): string {
  let hex = "";
  for (let index = 0; index < 32; index += 1) hex += Math.floor(rng.next() * 16).toString(16);
  const variant = (8 + Math.floor(rng.next() * 4)).toString(16);
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-${variant}${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

function randomToken(rng: Rng, length: number): string {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  let token = "";
  for (let index = 0; index < length; index += 1) token += rng.pick(alphabet.split(""));
  return token;
}

const slugify = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z]/g, "");

/**
 * Products launched recently, in days before "now". They make the "New arrivals"
 * rail and the "Newest" sort meaningful; everything else launched with the shop.
 */
const recentLaunches: Record<string, number> = {
  "wall-hooks": 12,
  "low-ikebana-bowl": 26,
  "ring-dish": 41,
  "linen-cushion-cover": 58,
  "incense-holder": 75,
  "hand-poured-soy-candle": 96,
};

function launchDate(product: SeedProduct, position: number, catalogStart: Date, now: Date): Date {
  const daysAgo = recentLaunches[product.slug];
  // The original range went live over the shop's first month, about one product a day.
  return daysAgo === undefined ? addDays(catalogStart, position) : addDays(now, -daysAgo);
}

/** The shop filter groups products by their main material. */
function materialFor(product: SeedProduct): string {
  if (product.slug === "hand-poured-soy-candle") return "Soy wax";
  if (product.slug === "waffle-linen-tea-towels") return "Linen blend";
  if (product.collection === "linen") return "Linen";
  return "Stoneware";
}

function skuPart(value: string): string {
  const digits = value.replace(/\D/g, "");
  if (digits) return digits;
  return value
    .toUpperCase()
    .replace(/[^A-Z]/g, "")
    .slice(0, 3);
}

const vatIncluded = (totalCents: number) => Math.round((totalCents * VAT_RATE) / (1 + VAT_RATE));

/* Internal shapes */

interface VariantMeta {
  id: string;
  /** Orders before this date can't include the variant. */
  launchedAt: Date;
  productId: string;
  productName: string;
  /** Cover photo, snapshotted onto order lines like the name and price. */
  imageUrl: string;
  collection: string;
  title: string;
  sku: string;
  priceCents: number;
  targetStock: number;
  weight: number;
}

interface CustomerMeta {
  id: string;
  name: string;
  email: string;
  createdAt: Date;
  address: AddressSnapshot;
  metro: boolean;
  loyalty: number;
  orderCount: number;
  lastOrderAt: Date | null;
}

interface StockMove {
  variantId: string;
  at: Date;
  delta: number;
  reason: InventoryReason;
  orderId?: string;
  note?: string;
  actorId?: string;
}

interface Timeline {
  paidAt: Date | null;
  fulfilledAt: Date | null;
  shippedAt: Date | null;
  deliveredAt: Date | null;
}

type Outcome = "normal" | "unpaid" | "cancelled" | "refunded";

export function generateSeed({ seed, now, orderCount = 300, customerCount = 60 }: SeedOptions): SeedData {
  const rng = createRng(seed);
  const yearAgo = addDays(now, -365);
  const catalogStart = addDays(now, -400);

  const data: SeedData = {
    collections: [],
    products: [],
    productCollections: [],
    productImages: [],
    variants: [],
    inventoryAdjustments: [],
    users: [],
    addresses: [],
    discounts: [],
    orders: [],
    orderItems: [],
    orderEvents: [],
    discountRedemptions: [],
    reviews: [],
    customerNotes: [],
    customerTags: [],
    signInEvents: [],
    wishlistItems: [],
    newsletterSubscribers: [],
    auditLogs: [],
    storeSettings: {
      id: 1,
      storeName: "Nord & Clay",
      supportEmail: "hello@nordandclay.studio",
      currency: "PHP",
      freeShippingThresholdCents: FREE_SHIPPING_THRESHOLD_CENTS,
      flatShippingCents: FLAT_SHIPPING_CENTS,
      vipLifetimeValueCents: 2_000_000,
      atRiskDays: 90,
    },
    demo: { adminId: uuid(rng), staffId: uuid(rng), customerId: uuid(rng) },
  };
  const { adminId, staffId, customerId: demoCustomerId } = data.demo;
  const staffIds = [adminId, staffId];

  /* Catalog */

  const collectionIds = new Map<string, string>();
  collectionsData.forEach((collection, position) => {
    const id = uuid(rng);
    collectionIds.set(collection.slug, id);
    const photo = collectionPhotos[collection.slug];
    if (!photo) throw new Error(`No cover photo for collection "${collection.slug}"`);
    data.collections.push({
      id,
      ...collection,
      position,
      imageUrl: unsplashSource(photo.id, "4:5").url,
      imageAlt: photo.alt,
      imageBlurDataUrl: photo.blurDataUrl,
      createdAt: catalogStart,
      updatedAt: catalogStart,
    });
  });

  const collectionPopularity: Record<string, number> = {
    tableware: 1.3,
    vessels: 0.9,
    linen: 1,
    objects: 1.1,
  };
  const variantMetas: VariantMeta[] = [];
  const productIdsBySlug = new Map<string, string>();
  const skus = new Set<string>();

  productsData.forEach((product, productPosition) => {
    const productId = uuid(rng);
    productIdsBySlug.set(product.slug, productId);
    const collectionId = collectionIds.get(product.collection);
    if (!collectionId) throw new Error(`Unknown collection "${product.collection}" on ${product.slug}`);

    const { code, collection: _collection, variants: productVariants, featured = false, ...copy } = product;
    const launchedAt = launchDate(product, productPosition, catalogStart, now);
    data.products.push({
      id: productId,
      ...copy,
      material: materialFor(product),
      featured,
      status: "PUBLISHED",
      seoTitle: `${product.name} | Nord & Clay`,
      seoDescription: product.summary,
      publishedAt: launchedAt,
      createdAt: addDays(launchedAt, -3),
      updatedAt: launchedAt,
    });
    const photos = productPhotos[product.slug];
    if (!photos || photos.length === 0) throw new Error(`No photos for product "${product.slug}"`);
    photos.forEach((photo, position) => {
      const source = unsplashSource(photo.id, "4:5");
      data.productImages.push({
        id: uuid(rng),
        productId,
        url: source.url,
        alt: photo.alt,
        width: source.width,
        height: source.height,
        blurDataUrl: photo.blurDataUrl,
        position,
        createdAt: addDays(launchedAt, -3),
      });
    });
    data.productCollections.push({ productId, collectionId, position: productPosition });

    productVariants.forEach((variant, position) => {
      const id = uuid(rng);
      const values = Object.values(variant.options);
      const sku = ["NC", code, ...values.map(skuPart)].join("-");
      if (skus.has(sku)) throw new Error(`Duplicate SKU ${sku}`);
      skus.add(sku);
      const title = values.join(" / ");
      data.variants.push({
        id,
        productId,
        sku,
        title,
        options: variant.options,
        priceCents: variant.priceCents,
        compareAtCents: variant.compareAtCents ?? null,
        // Final stock is set after the inventory ledger is replayed.
        stock: 0,
        lowStockThreshold: variant.lowStockThreshold ?? 5,
        position,
        createdAt: catalogStart,
        updatedAt: catalogStart,
      });
      variantMetas.push({
        id,
        launchedAt,
        productId,
        productName: product.name,
        imageUrl: unsplashSource(photos[0]!.id, "4:5").url,
        collection: product.collection,
        title,
        sku,
        priceCents: variant.priceCents,
        targetStock: variant.stock,
        weight:
          ((featured ? 2.2 : 1) * (collectionPopularity[product.collection] ?? 1)) /
          productVariants.length /
          (variant.priceCents > 300_000 ? 2 : 1),
      });
    });
  });

  /* People */

  const staffCreatedAt = addDays(now, -420);
  for (const [key, account] of Object.entries(demoAccounts)) {
    const id = key === "admin" ? adminId : key === "staff" ? staffId : demoCustomerId;
    const createdAt = key === "customer" ? addDays(now, -330) : staffCreatedAt;
    data.users.push({
      id,
      name: account.name,
      email: account.email,
      emailVerified: true,
      role: account.role,
      phone: key === "customer" ? "+639171234567" : null,
      lastSeenAt: addMinutes(now, -rng.int(20, 300)),
      createdAt,
      updatedAt: createdAt,
    });
  }

  const pickPlace = () => rng.weighted(places, (place) => place.weight);

  function makeAddress(fullName: string, phone: string): { snapshot: AddressSnapshot; metro: boolean } {
    const place = pickPlace();
    return {
      snapshot: {
        fullName,
        phone,
        line1: `${rng.int(1, 240)} ${rng.pick(streets)}`,
        line2: rng.chance(0.7) ? rng.pick(barangays) : undefined,
        city: place.city,
        province: place.province,
        postalCode: place.postalCode,
        country: "PH",
      },
      metro: place.province === "Metro Manila",
    };
  }

  const phone = () => `+639${rng.int(15, 99)}${String(rng.int(0, 9_999_999)).padStart(7, "0")}`;

  const customers: CustomerMeta[] = [];
  const usedNames = new Set<string>();
  const usedEmails = new Set<string>(Object.values(demoAccounts).map((account) => account.email));

  function addAddressRows(customer: CustomerMeta, customerPhone: string) {
    const { line2, ...rest } = customer.address;
    data.addresses.push({
      id: uuid(rng),
      userId: customer.id,
      label: "Home",
      ...rest,
      line2: line2 ?? null,
      phone: customerPhone,
      isDefault: true,
      createdAt: customer.createdAt,
      updatedAt: customer.createdAt,
    });
    if (rng.chance(0.25)) {
      const office = makeAddress(customer.name, customerPhone).snapshot;
      data.addresses.push({
        id: uuid(rng),
        userId: customer.id,
        label: "Office",
        ...office,
        line2: office.line2 ?? null,
        isDefault: false,
        createdAt: customer.createdAt,
        updatedAt: customer.createdAt,
      });
    }
  }

  // The demo customer, a regular in Quezon City.
  const demoPhone = "+639171234567";
  const demoCustomer: CustomerMeta = {
    id: demoCustomerId,
    name: demoAccounts.customer.name,
    email: demoAccounts.customer.email,
    createdAt: addDays(now, -330),
    address: {
      fullName: demoAccounts.customer.name,
      phone: demoPhone,
      line1: "48 Maginhawa Street",
      line2: "Brgy. Teachers Village",
      city: "Quezon City",
      province: "Metro Manila",
      postalCode: "1100",
      country: "PH",
    },
    metro: true,
    loyalty: 0,
    orderCount: 0,
    lastOrderAt: null,
  };
  addAddressRows(demoCustomer, demoPhone);

  while (customers.length < customerCount) {
    const first = rng.pick(firstNames);
    const last = rng.pick(lastNames);
    const name = `${first} ${last}`;
    if (usedNames.has(name)) continue;
    usedNames.add(name);

    let email = `${slugify(first)}.${slugify(last)}@${rng.pick(emailDomains)}`;
    if (usedEmails.has(email)) email = email.replace("@", `${rng.int(2, 99)}@`);
    usedEmails.add(email);

    const customerPhone = phone();
    const { snapshot, metro } = makeAddress(name, customerPhone);
    const createdAt = addMinutes(addDays(now, -rng.int(5, 400)), rng.int(0, 1439));
    const roll = rng.next();
    const customer: CustomerMeta = {
      id: uuid(rng),
      name,
      email,
      createdAt,
      address: snapshot,
      metro,
      // A few regulars, many occasional buyers, some one-off.
      loyalty: roll < 0.2 ? 5 : roll < 0.7 ? 1.5 : 0.6,
      orderCount: 0,
      lastOrderAt: null,
    };
    customers.push(customer);
    data.users.push({
      id: customer.id,
      name,
      email,
      emailVerified: rng.chance(0.9),
      role: "CUSTOMER",
      phone: customerPhone,
      createdAt,
      updatedAt: createdAt,
    });
    addAddressRows(customer, customerPhone);
  }

  /* Discounts */

  const nowLocalYear = local(now).getUTCFullYear();
  let holidayEndYear = nowLocalYear;
  if (Date.UTC(holidayEndYear, 0, 3, 23, 59, 59) - MANILA_OFFSET_MS > now.getTime()) holidayEndYear -= 1;
  const holidayStart = new Date(Date.UTC(holidayEndYear - 1, 10, 15) - MANILA_OFFSET_MS);
  const holidayEnd = new Date(Date.UTC(holidayEndYear, 0, 3, 23, 59, 59) - MANILA_OFFSET_MS);
  const linenStart = addDays(now, -150);

  const discountIds = {
    welcome: uuid(rng),
    linen: uuid(rng),
    studio: uuid(rng),
    holiday: uuid(rng),
  };
  data.discounts.push(
    {
      id: discountIds.welcome,
      code: "WELCOME10",
      description: "10% off a first order for newsletter subscribers.",
      type: "PERCENTAGE",
      value: 10,
      scope: "ALL",
      perCustomerLimit: 1,
      startsAt: catalogStart,
      createdAt: catalogStart,
      updatedAt: catalogStart,
    },
    {
      id: discountIds.linen,
      code: "LINEN15",
      description: "15% off everything in the Linen collection.",
      type: "PERCENTAGE",
      value: 15,
      scope: "COLLECTION",
      collectionId: collectionIds.get("linen") ?? null,
      startsAt: linenStart,
      createdAt: addDays(linenStart, -2),
      updatedAt: addDays(linenStart, -2),
    },
    {
      id: discountIds.studio,
      code: "STUDIO500",
      description: "₱500 off orders of ₱4,000 or more.",
      type: "FIXED",
      value: 50_000,
      scope: "ALL",
      minSubtotalCents: 400_000,
      usageLimit: 200,
      startsAt: catalogStart,
      createdAt: catalogStart,
      updatedAt: catalogStart,
    },
    {
      id: discountIds.holiday,
      code: "HOLIDAY20",
      description: "20% off for the holidays. Ended on 3 January.",
      type: "PERCENTAGE",
      value: 20,
      scope: "ALL",
      startsAt: holidayStart,
      endsAt: holidayEnd,
      createdAt: addDays(holidayStart, -3),
      updatedAt: addDays(holidayStart, -3),
    },
  );
  const discountCodes: Record<keyof typeof discountIds, string> = {
    welcome: "WELCOME10",
    linen: "LINEN15",
    studio: "STUDIO500",
    holiday: "HOLIDAY20",
  };
  const discountUsage = new Map<string, number>();

  /* Orders */

  const stockMoves: StockMove[] = [];
  const deliveredLines: {
    customer: CustomerMeta;
    variant: VariantMeta;
    orderId: string;
    deliveredAt: Date;
  }[] = [];

  function pickLines(at: Date): { variant: VariantMeta; quantity: number }[] {
    const available = variantMetas.filter((meta) => meta.launchedAt <= at);
    const lineCount = rng.weighted([1, 2, 3, 4], (count) => [45, 30, 17, 8][count - 1] ?? 1);
    const chosen = new Map<string, { variant: VariantMeta; quantity: number }>();
    while (chosen.size < Math.min(lineCount, available.length)) {
      const variant = rng.weighted(available, (meta) => meta.weight);
      if (chosen.has(variant.id)) continue;
      const quantity =
        variant.collection === "tableware"
          ? rng.weighted([1, 2, 4, 6], (q) => ({ 1: 45, 2: 25, 4: 25, 6: 5 })[q] ?? 1)
          : rng.weighted([1, 2, 3], (q) => ({ 1: 80, 2: 16, 3: 4 })[q] ?? 1);
      chosen.set(variant.id, { variant, quantity });
    }
    return [...chosen.values()];
  }

  function buildTimeline(
    createdAt: Date,
    metro: boolean,
    override?: Partial<Record<keyof Timeline, number>>,
  ): Timeline {
    // Override values are hours after the previous step.
    const hours = {
      paidAt: override?.paidAt ?? rng.int(2, 25) / 60,
      fulfilledAt: override?.fulfilledAt ?? rng.int(10, 44),
      shippedAt: override?.shippedAt ?? rng.int(4, 24),
      deliveredAt: override?.deliveredAt ?? (metro ? rng.int(20, 48) : rng.int(48, 120)),
    };
    const paidAt = new Date(createdAt.getTime() + hours.paidAt * 3_600_000);
    const fulfilledAt = new Date(paidAt.getTime() + hours.fulfilledAt * 3_600_000);
    const shippedAt = new Date(fulfilledAt.getTime() + hours.shippedAt * 3_600_000);
    const deliveredAt = new Date(shippedAt.getTime() + hours.deliveredAt * 3_600_000);
    const due = (date: Date) => (date.getTime() <= now.getTime() ? date : null);
    return {
      paidAt: due(paidAt),
      fulfilledAt: due(fulfilledAt),
      shippedAt: due(shippedAt),
      deliveredAt: due(deliveredAt),
    };
  }

  const staffNotes = [
    "Customer asked for gift wrapping. Added a handwritten card.",
    "Called to confirm the address. Added the gate code to the label.",
    "Repacked with extra corner protection before handover.",
    "Customer asked to hold shipping until the weekend.",
    "Swapped one piece for a better-matched glaze from the same batch.",
  ];

  interface BuildOrderInput {
    createdAt: Date;
    customer: CustomerMeta | null;
    outcome?: Outcome;
    timelineOverride?: Partial<Record<keyof Timeline, number>>;
  }

  function buildOrder({ createdAt, customer, outcome: forcedOutcome, timelineOverride }: BuildOrderInput) {
    const orderId = uuid(rng);
    const guestName = `${rng.pick(firstNames)} ${rng.pick(lastNames)}`;
    const guest = customer ? null : makeAddress(guestName, phone());
    const email = customer?.email ?? `${slugify(guestName)}${rng.int(1, 999)}@${rng.pick(emailDomains)}`;
    const address = customer?.address ?? guest?.snapshot;
    const metro = customer?.metro ?? guest?.metro ?? true;
    if (!address) throw new Error("Order without an address");

    const lines = pickLines(createdAt);
    const subtotalCents = lines.reduce((sum, line) => sum + line.variant.priceCents * line.quantity, 0);

    /* Discount */
    let discountKey: keyof typeof discountIds | null = null;
    let discountCents = 0;
    const inHoliday = createdAt >= holidayStart && createdAt <= holidayEnd;
    const linenSubtotal = lines
      .filter((line) => line.variant.collection === "linen")
      .reduce((sum, line) => sum + line.variant.priceCents * line.quantity, 0);
    if (customer && customer.orderCount === 0 && rng.chance(0.35)) {
      discountKey = "welcome";
      discountCents = Math.round(subtotalCents * 0.1);
    } else if (inHoliday && rng.chance(0.4)) {
      discountKey = "holiday";
      discountCents = Math.round(subtotalCents * 0.2);
    } else if (linenSubtotal > 0 && createdAt >= linenStart && rng.chance(0.2)) {
      discountKey = "linen";
      discountCents = Math.round(linenSubtotal * 0.15);
    } else if (subtotalCents >= 400_000 && rng.chance(0.25)) {
      discountKey = "studio";
      discountCents = 50_000;
    }

    const afterDiscount = subtotalCents - discountCents;
    const shippingCents = afterDiscount >= FREE_SHIPPING_THRESHOLD_CENTS ? 0 : FLAT_SHIPPING_CENTS;
    const totalCents = afterDiscount + shippingCents;

    /* Lifecycle */
    const outcome: Outcome =
      forcedOutcome ??
      rng.weighted<Outcome>(
        ["normal", "unpaid", "cancelled", "refunded"],
        (o) => ({ normal: 92.5, unpaid: 3, cancelled: 2.5, refunded: 2 })[o],
      );
    const timeline = buildTimeline(createdAt, metro, timelineOverride);
    // Widened on purpose: `move()` updates it from a closure, which TypeScript's narrowing can't see.
    let status = "PENDING" as OrderStatus;
    let cancelledAt: Date | null = null;
    let refundedAt: Date | null = null;

    const events: Row<typeof orderEvents>[] = [];
    const event = (row: Omit<Row<typeof orderEvents>, "orderId" | "id">) =>
      events.push({ id: uuid(rng), orderId, ...row });
    event({ type: "CREATED", message: "Order placed", customerVisible: true, createdAt });

    const carrier = rng.pick(carriers);
    let trackingNumber: string | null = null;

    if (outcome === "unpaid") {
      timeline.paidAt = timeline.fulfilledAt = timeline.shippedAt = timeline.deliveredAt = null;
      const closeAt = addDays(createdAt, 1);
      if (closeAt <= now) {
        status = "CANCELLED";
        cancelledAt = closeAt;
        event({
          type: "STATUS_CHANGED",
          fromStatus: "PENDING",
          toStatus: "CANCELLED",
          message: "Payment wasn’t completed. The order closed automatically after 24 hours.",
          customerVisible: true,
          createdAt: closeAt,
        });
      }
    } else {
      const move = (to: OrderStatus, at: Date | null, message: string, actorId?: string) => {
        if (!at) return false;
        event({
          type: "STATUS_CHANGED",
          fromStatus: status,
          toStatus: to,
          message,
          customerVisible: true,
          actorId,
          createdAt: at,
        });
        status = to;
        return true;
      };

      if (move("PAID", timeline.paidAt, "Payment received")) {
        event({
          type: "EMAIL_SENT",
          message: `Order confirmation sent to ${email}`,
          createdAt: addMinutes(timeline.paidAt ?? createdAt, 1),
        });
        for (const line of lines) {
          stockMoves.push({
            variantId: line.variant.id,
            at: timeline.paidAt ?? createdAt,
            delta: -line.quantity,
            reason: "ORDER",
            orderId,
          });
        }
      }

      const cancelAt = timeline.paidAt ? addMinutes(timeline.paidAt, rng.int(60, 600)) : null;
      if (
        outcome === "cancelled" &&
        cancelAt &&
        cancelAt <= now &&
        (!timeline.fulfilledAt || cancelAt < timeline.fulfilledAt)
      ) {
        cancelledAt = cancelAt;
        timeline.fulfilledAt = timeline.shippedAt = timeline.deliveredAt = null;
        move(
          "CANCELLED",
          cancelAt,
          "Cancelled at the customer’s request. Payment refunded in full.",
          rng.pick(staffIds),
        );
        for (const line of lines) {
          stockMoves.push({
            variantId: line.variant.id,
            at: cancelAt,
            delta: line.quantity,
            reason: "CANCELLATION",
            orderId,
          });
        }
      } else {
        const packer = rng.pick(staffIds);
        move("FULFILLED", timeline.fulfilledAt, "Packed and ready to ship", packer);
        if (timeline.shippedAt) {
          trackingNumber = `${carrier.prefix}${String(rng.int(100_000_000, 999_999_999))}`;
          event({
            type: "TRACKING_ADDED",
            message: `${carrier.name} tracking number ${trackingNumber}`,
            customerVisible: true,
            actorId: packer,
            metadata: { carrier: carrier.name, trackingNumber },
            createdAt: timeline.shippedAt,
          });
          move("SHIPPED", timeline.shippedAt, `Shipped with ${carrier.name}`, packer);
          event({
            type: "EMAIL_SENT",
            message: `Shipping update sent to ${email}`,
            createdAt: addMinutes(timeline.shippedAt, 1),
          });
        }
        move("DELIVERED", timeline.deliveredAt, "Delivered");

        const refundAt = timeline.deliveredAt ? addDays(timeline.deliveredAt, rng.int(3, 12)) : null;
        if (outcome === "refunded" && refundAt && refundAt <= now) {
          refundedAt = refundAt;
          const actor = adminId;
          event({
            type: "REFUNDED",
            message: "Arrived damaged. Refunded in full; no return needed.",
            customerVisible: true,
            actorId: actor,
            metadata: { amountCents: totalCents },
            createdAt: refundAt,
          });
          move("REFUNDED", refundAt, "Order refunded", actor);
        }
      }

      if (rng.chance(0.06) && timeline.paidAt) {
        event({
          type: "NOTE_ADDED",
          message: rng.pick(staffNotes),
          actorId: rng.pick(staffIds),
          createdAt: addMinutes(timeline.paidAt, rng.int(30, 300)),
        });
      }
    }

    // Unpaid orders never redeemed their code.
    const redeemed = discountKey !== null && timeline.paidAt !== null;
    const discountId = discountKey ? discountIds[discountKey] : null;
    if (redeemed && discountId) {
      discountUsage.set(discountId, (discountUsage.get(discountId) ?? 0) + 1);
      data.discountRedemptions.push({
        id: uuid(rng),
        discountId,
        orderId,
        userId: customer?.id ?? null,
        email,
        amountCents: discountCents,
        createdAt: timeline.paidAt ?? createdAt,
      });
    }

    const paid = timeline.paidAt !== null;
    data.orders.push({
      id: orderId,
      userId: customer?.id ?? null,
      email,
      status,
      currency: "PHP",
      subtotalCents,
      discountCents,
      shippingCents,
      taxCents: vatIncluded(totalCents),
      totalCents,
      discountId,
      discountCode: discountKey ? discountCodes[discountKey] : null,
      stripeSessionId: `cs_test_${randomToken(rng, 24)}`,
      stripePaymentIntentId: paid ? `pi_${randomToken(rng, 24)}` : null,
      shippingAddress: address,
      trackingNumber,
      carrier: trackingNumber ? carrier.name : null,
      paidAt: timeline.paidAt,
      shippedAt: timeline.shippedAt,
      deliveredAt: timeline.deliveredAt,
      cancelledAt,
      refundedAt,
      createdAt,
      updatedAt: events.reduce(
        (latest, row) => (row.createdAt && row.createdAt > latest ? row.createdAt : latest),
        createdAt,
      ),
    });

    for (const line of lines) {
      data.orderItems.push({
        id: uuid(rng),
        orderId,
        productId: line.variant.productId,
        variantId: line.variant.id,
        productName: line.variant.productName,
        variantTitle: line.variant.title,
        sku: line.variant.sku,
        imageUrl: line.variant.imageUrl,
        unitPriceCents: line.variant.priceCents,
        quantity: line.quantity,
        lineTotalCents: line.variant.priceCents * line.quantity,
      });
      if (customer && timeline.deliveredAt && status === "DELIVERED") {
        deliveredLines.push({ customer, variant: line.variant, orderId, deliveredAt: timeline.deliveredAt });
      }
    }
    data.orderEvents.push(...events);

    if (customer && paid) {
      customer.orderCount += 1;
      customer.lastOrderAt = createdAt;
    }
  }

  // Order dates: one weighted draw per order over the past 365 days.
  const today = manilaMidnight(now);
  const days = Array.from({ length: 365 }, (_, index) => addDays(today, -index));
  const plannedDates = Array.from({ length: orderCount }, () => {
    const day = rng.weighted(days, (candidate) => dayWeight(candidate, yearAgo, now));
    const hour = rng.weighted(
      hourWeights.map((_, index) => index),
      (index) => hourWeights[index] ?? 1,
    );
    let at = addMinutes(day, hour * 60 + rng.int(0, 59));
    if (at >= now) at = addMinutes(now, -rng.int(15, 240));
    return at;
  });

  // The demo customer's history: one of every stage, so every account screen has something to show.
  const demoOrders: BuildOrderInput[] = [
    { createdAt: addMinutes(now, -rng.int(120, 400)), customer: demoCustomer, outcome: "normal" },
    {
      createdAt: addDays(now, -2.5),
      customer: demoCustomer,
      outcome: "normal",
      timelineOverride: { paidAt: 0.1, fulfilledAt: 18, shippedAt: 10, deliveredAt: 96 },
    },
    { createdAt: addDays(now, -26), customer: demoCustomer, outcome: "normal" },
    { createdAt: addDays(now, -95), customer: demoCustomer, outcome: "normal" },
    { createdAt: addDays(now, -190), customer: demoCustomer, outcome: "normal" },
    { createdAt: addDays(now, -310), customer: demoCustomer, outcome: "normal" },
  ];

  const allOrders: BuildOrderInput[] = [
    ...demoOrders,
    ...plannedDates.map((createdAt) => {
      const eligible = customers.filter((customer) => customer.createdAt <= createdAt);
      const customer =
        eligible.length > 0 && rng.chance(0.85) ? rng.weighted(eligible, (c) => c.loyalty) : null;
      return { createdAt, customer };
    }),
  ];
  // Chronological, so order numbers (from the sequence) increase with time.
  allOrders.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  for (const input of allOrders) buildOrder(input);

  for (const discount of data.discounts) discount.usageCount = discountUsage.get(discount.id ?? "") ?? 0;

  /* Inventory ledger: replayed per variant so every stockAfter is exact. */

  const damaged = rng.shuffle(variantMetas).slice(0, 4);
  for (const variant of damaged) {
    stockMoves.push({
      variantId: variant.id,
      at: addMinutes(addDays(now, -rng.int(10, 300)), rng.int(0, 600)),
      delta: -1,
      reason: "DAMAGE",
      note: "Chipped in the studio during a product shoot.",
      actorId: staffId,
    });
  }

  const restockAt = addDays(now, -150);
  for (const variant of variantMetas) {
    const moves = stockMoves
      .filter((move) => move.variantId === variant.id)
      .sort((a, b) => a.at.getTime() - b.at.getTime());
    const net = moves.reduce((sum, move) => sum + move.delta, 0);
    const total = variant.targetStock - net;
    const restock = total >= 12 ? Math.round(total * 0.4) : 0;
    const opening: StockMove = {
      variantId: variant.id,
      at: catalogStart,
      delta: total - restock,
      reason: "INITIAL",
      note: "Opening stock count",
      actorId: adminId,
    };
    const ledger: StockMove[] = [
      opening,
      ...(restock > 0
        ? [
            {
              variantId: variant.id,
              at: restockAt,
              delta: restock,
              reason: "RESTOCK" as const,
              note: "Kiln batch received",
              actorId: staffId,
            },
          ]
        : []),
      ...moves,
    ].sort((a, b) => a.at.getTime() - b.at.getTime());

    // Stock must never dip below zero along the way: if it would, move units from the restock into the opening count.
    let running = 0;
    let lowest = 0;
    let lowestAt = catalogStart;
    for (const move of ledger) {
      running += move.delta;
      if (running < lowest) {
        lowest = running;
        lowestAt = move.at;
      }
    }
    if (lowest < 0) {
      const shift = -lowest;
      opening.delta += shift;
      const restockMove = ledger.find((move) => move.reason === "RESTOCK");
      // Only a dip before the restock can be covered by moving units; a later dip keeps the extra stock.
      if (restockMove && lowestAt < restockMove.at) {
        const fromRestock = Math.min(shift, restockMove.delta - 1);
        restockMove.delta -= fromRestock;
      }
    }

    let stock = 0;
    for (const move of ledger) {
      stock += move.delta;
      if (stock < 0) throw new Error(`Seed ledger for ${variant.sku} goes negative`);
      data.inventoryAdjustments.push({
        id: uuid(rng),
        variantId: move.variantId,
        delta: move.delta,
        stockAfter: stock,
        reason: move.reason,
        note: move.note ?? null,
        actorId: move.actorId ?? null,
        orderId: move.orderId ?? null,
        createdAt: move.at,
      });
    }
    const row = data.variants.find((candidate) => candidate.id === variant.id);
    if (row) row.stock = stock;
  }

  /* Reviews: from customers whose order was delivered. */

  const reviewed = new Set<string>();
  for (const line of rng.shuffle(deliveredLines)) {
    if (data.reviews.length >= 80) break;
    const key = `${line.customer.id}:${line.variant.productId}`;
    if (reviewed.has(key) || !rng.chance(0.45)) continue;
    const createdAt = addMinutes(addDays(line.deliveredAt, rng.int(2, 21)), rng.int(0, 600));
    if (createdAt > now) continue;
    reviewed.add(key);

    const rating = rng.weighted([5, 4, 3, 2, 1], (r) => ({ 5: 52, 4: 30, 3: 9, 2: 5, 1: 4 })[r] ?? 1);
    const template = rng.pick(reviewTemplates[line.variant.collection]?.[bandFor(rating)] ?? []);
    const recent = now.getTime() - createdAt.getTime() < 10 * DAY_MS;
    const status = recent && rng.chance(0.7) ? "PENDING" : rng.chance(0.93) ? "APPROVED" : "REJECTED";
    const moderatedAt = status === "PENDING" ? null : addMinutes(createdAt, rng.int(60, 2880));
    const moderator = rng.pick(staffIds);
    const reviewId = uuid(rng);
    data.reviews.push({
      id: reviewId,
      productId: line.variant.productId,
      userId: line.customer.id,
      orderId: line.orderId,
      rating,
      title: template.title,
      body: template.body,
      status,
      verifiedPurchase: true,
      moderatedAt: moderatedAt && moderatedAt <= now ? moderatedAt : null,
      moderatedById: moderatedAt ? moderator : null,
      createdAt,
      updatedAt: moderatedAt ?? createdAt,
    });
    if (moderatedAt && moderatedAt <= now) {
      data.auditLogs.push({
        id: uuid(rng),
        actorId: moderator,
        actorEmail: moderator === adminId ? demoAccounts.admin.email : demoAccounts.staff.email,
        action: status === "APPROVED" ? "review.approved" : "review.rejected",
        entityType: "review",
        entityId: reviewId,
        before: { status: "PENDING" },
        after: { status },
        createdAt: moderatedAt,
      });
    }
  }

  for (const discount of data.discounts) {
    data.auditLogs.push({
      id: uuid(rng),
      actorId: adminId,
      actorEmail: demoAccounts.admin.email,
      action: "discount.created",
      entityType: "discount",
      entityId: discount.id ?? "",
      after: { code: discount.code, type: discount.type, value: discount.value },
      createdAt: discount.createdAt,
    });
  }

  /* CRM: last seen, tags, notes, wishlists, newsletter. */

  for (const customer of [demoCustomer, ...customers]) {
    const user = data.users.find((candidate) => candidate.id === customer.id);
    if (!user || customer === demoCustomer) continue;
    const anchor = customer.lastOrderAt ?? customer.createdAt;
    const seen = addMinutes(anchor, rng.int(0, 60 * 24 * 20));
    user.lastSeenAt = seen > now ? addMinutes(now, -rng.int(30, 600)) : seen;
  }

  const lifetimeValue = new Map<string, number>();
  for (const order of data.orders) {
    if (!order.userId || !order.paidAt || order.status === "REFUNDED" || order.status === "CANCELLED")
      continue;
    lifetimeValue.set(order.userId, (lifetimeValue.get(order.userId) ?? 0) + order.totalCents);
  }
  const bySpend = [...customers].sort(
    (a, b) => (lifetimeValue.get(b.id) ?? 0) - (lifetimeValue.get(a.id) ?? 0),
  );
  const tag = (customer: CustomerMeta, name: string) =>
    data.customerTags.push({
      customerId: customer.id,
      tag: name,
      createdById: rng.pick(staffIds),
      createdAt: addDays(now, -rng.int(1, 120)),
    });

  bySpend.slice(0, 3).forEach((customer) => tag(customer, "VIP"));
  const others = rng.shuffle(bySpend.slice(3));
  others.slice(0, 3).forEach((customer) => tag(customer, "Wholesale"));
  others.slice(3, 7).forEach((customer) => tag(customer, "Gift buyer"));
  others.slice(7, 12).forEach((customer) => tag(customer, "Studio class"));
  others.slice(12, 13).forEach((customer) => tag(customer, "Press"));
  tag(demoCustomer, "Studio class");

  const admin = demoAccounts.admin.name;
  const noteTemplates: { body: string; mentionAdmin?: boolean }[] = [
    { body: "Prefers Moss glaze. Let them know when the next Moss kiln batch is out." },
    {
      body: `Asked about wholesale pricing for a café opening in March. @${admin} to follow up.`,
      mentionAdmin: true,
    },
    { body: "Joined the Saturday throwing class in the studio. Loved the bud vases." },
    { body: "Had a chipped platter last time. Double-box anything large for this customer." },
    { body: "Orders gifts every December. Offer the gift-note option early in November." },
    {
      body: `Wants a custom set of 12 dinner plates for a wedding. @${admin} to confirm the lead time.`,
      mentionAdmin: true,
    },
    { body: "Lives in a condo with strict delivery hours; ship to the office address instead." },
    { body: "Featured us in a home-tour article. Send a thank-you card with the next order." },
  ];
  for (const customer of bySpend.slice(0, 18)) {
    const noteCount = rng.int(0, 2);
    for (let index = 0; index < noteCount; index += 1) {
      const template = rng.pick(noteTemplates);
      const createdAt = addMinutes(addDays(now, -rng.int(1, 200)), rng.int(0, 600));
      data.customerNotes.push({
        id: uuid(rng),
        customerId: customer.id,
        authorId: rng.pick(staffIds),
        body: template.body,
        mentions: template.mentionAdmin ? [adminId] : [],
        createdAt: createdAt < customer.createdAt ? addDays(customer.createdAt, 1) : createdAt,
      });
    }
  }
  data.customerNotes.push({
    id: uuid(rng),
    customerId: demoCustomerId,
    authorId: staffId,
    body: "Regular since last year. Took the Saturday throwing class and buys Chalk glaze to match their set.",
    mentions: [],
    createdAt: addDays(now, -40),
  });

  // Sign-ins: one shortly before each order placed while signed in, plus the last visit.
  for (const order of data.orders) {
    if (!order.userId || !order.createdAt) continue;
    data.signInEvents.push({
      id: uuid(rng),
      userId: order.userId,
      createdAt: addMinutes(order.createdAt, -rng.int(2, 90)),
    });
  }
  for (const user of data.users) {
    if (user.lastSeenAt)
      data.signInEvents.push({ id: uuid(rng), userId: user.id, createdAt: user.lastSeenAt });
  }

  const productIds = [...productIdsBySlug.values()];
  for (const slug of ["tall-ribbed-vase", "linen-tablecloth", "serving-platter", "hand-poured-soy-candle"]) {
    const productId = productIdsBySlug.get(slug);
    if (productId)
      data.wishlistItems.push({
        userId: demoCustomerId,
        productId,
        createdAt: addDays(now, -rng.int(1, 60)),
      });
  }
  for (const customer of rng.shuffle(customers).slice(0, 15)) {
    for (const productId of rng.shuffle(productIds).slice(0, rng.int(1, 3))) {
      data.wishlistItems.push({ userId: customer.id, productId, createdAt: addDays(now, -rng.int(1, 200)) });
    }
  }

  const subscribed = new Set<string>();
  const subscribe = (email: string, createdAt: Date, source: string) => {
    if (subscribed.has(email)) return;
    subscribed.add(email);
    data.newsletterSubscribers.push({
      id: uuid(rng),
      email,
      source,
      createdAt,
      unsubscribedAt: rng.chance(0.05) ? addDays(createdAt, rng.int(10, 90)) : null,
    });
  };
  subscribe(demoCustomer.email, demoCustomer.createdAt, "checkout");
  for (const customer of customers)
    if (rng.chance(0.55)) subscribe(customer.email, customer.createdAt, "checkout");
  while (subscribed.size < 130) {
    const email = `${slugify(rng.pick(firstNames))}.${slugify(rng.pick(lastNames))}${rng.int(1, 99)}@${rng.pick(emailDomains)}`;
    subscribe(email, addMinutes(addDays(now, -rng.int(1, 400)), rng.int(0, 1439)), "footer");
  }
  // Unsubscribe dates must not be in the future.
  for (const subscriber of data.newsletterSubscribers) {
    if (subscriber.unsubscribedAt && subscriber.unsubscribedAt > now) subscriber.unsubscribedAt = null;
  }

  return data;
}
