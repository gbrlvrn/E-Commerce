import { relations } from "drizzle-orm";

import { accounts, sessions, users } from "./auth.ts";
import {
  collections,
  inventoryAdjustments,
  productCollections,
  productImages,
  products,
  stockNotifications,
  variants,
} from "./catalog.ts";
import {
  cartItems,
  carts,
  discountRedemptions,
  discounts,
  orderEvents,
  orderItems,
  orders,
  wishlistItems,
} from "./commerce.ts";
import { addresses, customerNotes, customerTags, reviews } from "./crm.ts";

export const usersRelations = relations(users, ({ many, one }) => ({
  sessions: many(sessions),
  accounts: many(accounts),
  addresses: many(addresses),
  orders: many(orders),
  reviews: many(reviews, { relationName: "reviewAuthor" }),
  tags: many(customerTags, { relationName: "taggedCustomer" }),
  notes: many(customerNotes, { relationName: "notedCustomer" }),
  wishlist: many(wishlistItems),
  cart: one(carts),
}));

export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, { fields: [sessions.userId], references: [users.id] }),
}));

export const accountsRelations = relations(accounts, ({ one }) => ({
  user: one(users, { fields: [accounts.userId], references: [users.id] }),
}));

export const collectionsRelations = relations(collections, ({ many }) => ({
  products: many(productCollections),
}));

export const productsRelations = relations(products, ({ many }) => ({
  variants: many(variants),
  images: many(productImages),
  collections: many(productCollections),
  reviews: many(reviews),
}));

export const productCollectionsRelations = relations(productCollections, ({ one }) => ({
  product: one(products, { fields: [productCollections.productId], references: [products.id] }),
  collection: one(collections, { fields: [productCollections.collectionId], references: [collections.id] }),
}));

export const variantsRelations = relations(variants, ({ one, many }) => ({
  product: one(products, { fields: [variants.productId], references: [products.id] }),
  images: many(productImages),
  adjustments: many(inventoryAdjustments),
  stockNotifications: many(stockNotifications),
}));

export const stockNotificationsRelations = relations(stockNotifications, ({ one }) => ({
  variant: one(variants, { fields: [stockNotifications.variantId], references: [variants.id] }),
  user: one(users, { fields: [stockNotifications.userId], references: [users.id] }),
}));

export const productImagesRelations = relations(productImages, ({ one }) => ({
  product: one(products, { fields: [productImages.productId], references: [products.id] }),
  variant: one(variants, { fields: [productImages.variantId], references: [variants.id] }),
}));

export const inventoryAdjustmentsRelations = relations(inventoryAdjustments, ({ one }) => ({
  variant: one(variants, { fields: [inventoryAdjustments.variantId], references: [variants.id] }),
  actor: one(users, { fields: [inventoryAdjustments.actorId], references: [users.id] }),
}));

export const cartsRelations = relations(carts, ({ one, many }) => ({
  user: one(users, { fields: [carts.userId], references: [users.id] }),
  items: many(cartItems),
}));

export const cartItemsRelations = relations(cartItems, ({ one }) => ({
  cart: one(carts, { fields: [cartItems.cartId], references: [carts.id] }),
  variant: one(variants, { fields: [cartItems.variantId], references: [variants.id] }),
}));

export const wishlistItemsRelations = relations(wishlistItems, ({ one }) => ({
  user: one(users, { fields: [wishlistItems.userId], references: [users.id] }),
  product: one(products, { fields: [wishlistItems.productId], references: [products.id] }),
}));

export const discountsRelations = relations(discounts, ({ one, many }) => ({
  collection: one(collections, { fields: [discounts.collectionId], references: [collections.id] }),
  product: one(products, { fields: [discounts.productId], references: [products.id] }),
  redemptions: many(discountRedemptions),
}));

export const ordersRelations = relations(orders, ({ one, many }) => ({
  user: one(users, { fields: [orders.userId], references: [users.id] }),
  items: many(orderItems),
  events: many(orderEvents),
  discount: one(discounts, { fields: [orders.discountId], references: [discounts.id] }),
}));

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, { fields: [orderItems.orderId], references: [orders.id] }),
  product: one(products, { fields: [orderItems.productId], references: [products.id] }),
  variant: one(variants, { fields: [orderItems.variantId], references: [variants.id] }),
}));

export const orderEventsRelations = relations(orderEvents, ({ one }) => ({
  order: one(orders, { fields: [orderEvents.orderId], references: [orders.id] }),
  actor: one(users, { fields: [orderEvents.actorId], references: [users.id] }),
}));

export const discountRedemptionsRelations = relations(discountRedemptions, ({ one }) => ({
  discount: one(discounts, { fields: [discountRedemptions.discountId], references: [discounts.id] }),
  order: one(orders, { fields: [discountRedemptions.orderId], references: [orders.id] }),
}));

export const addressesRelations = relations(addresses, ({ one }) => ({
  user: one(users, { fields: [addresses.userId], references: [users.id] }),
}));

export const reviewsRelations = relations(reviews, ({ one }) => ({
  product: one(products, { fields: [reviews.productId], references: [products.id] }),
  user: one(users, { fields: [reviews.userId], references: [users.id], relationName: "reviewAuthor" }),
  order: one(orders, { fields: [reviews.orderId], references: [orders.id] }),
}));

export const customerNotesRelations = relations(customerNotes, ({ one }) => ({
  customer: one(users, {
    fields: [customerNotes.customerId],
    references: [users.id],
    relationName: "notedCustomer",
  }),
  author: one(users, { fields: [customerNotes.authorId], references: [users.id] }),
}));

export const customerTagsRelations = relations(customerTags, ({ one }) => ({
  customer: one(users, {
    fields: [customerTags.customerId],
    references: [users.id],
    relationName: "taggedCustomer",
  }),
}));
