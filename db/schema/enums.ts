import { pgEnum } from "drizzle-orm/pg-core";

export const roleEnum = pgEnum("role", ["CUSTOMER", "STAFF", "ADMIN"]);

export const productStatusEnum = pgEnum("product_status", ["DRAFT", "PUBLISHED", "ARCHIVED"]);

export const orderStatusEnum = pgEnum("order_status", [
  "PENDING",
  "PAID",
  "FULFILLED",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
  "REFUNDED",
]);

export const orderEventTypeEnum = pgEnum("order_event_type", [
  "CREATED",
  "STATUS_CHANGED",
  "NOTE_ADDED",
  "TRACKING_ADDED",
  "REFUNDED",
  "EMAIL_SENT",
]);

export const inventoryReasonEnum = pgEnum("inventory_reason", [
  "INITIAL",
  "RESTOCK",
  "ORDER",
  "CANCELLATION",
  "RETURN",
  "DAMAGE",
  "CORRECTION",
]);

export const reviewStatusEnum = pgEnum("review_status", ["PENDING", "APPROVED", "REJECTED"]);

export const discountTypeEnum = pgEnum("discount_type", ["PERCENTAGE", "FIXED"]);

export const discountScopeEnum = pgEnum("discount_scope", ["ALL", "COLLECTION", "PRODUCT"]);

export type Role = (typeof roleEnum.enumValues)[number];
export type ProductStatus = (typeof productStatusEnum.enumValues)[number];
export type OrderStatus = (typeof orderStatusEnum.enumValues)[number];
export type OrderEventType = (typeof orderEventTypeEnum.enumValues)[number];
export type InventoryReason = (typeof inventoryReasonEnum.enumValues)[number];
export type ReviewStatus = (typeof reviewStatusEnum.enumValues)[number];
export type DiscountType = (typeof discountTypeEnum.enumValues)[number];
export type DiscountScope = (typeof discountScopeEnum.enumValues)[number];

/** Storefront funnel steps, counted per anonymous visitor per day. */
export const analyticsEventTypeEnum = pgEnum("analytics_event_type", [
  "VISIT",
  "PRODUCT_VIEW",
  "ADD_TO_CART",
  "CHECKOUT_STARTED",
  "ORDER_PLACED",
]);
