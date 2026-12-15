/**
 * Demo accounts, shown on the sign-in page and created by the seed. Imported
 * by db/seed with a relative path, so this file must not use the @/ alias.
 */

export const DEMO_PASSWORD = "demo1234";

export const demoAccounts = {
  admin: {
    email: "admin@demo.com",
    name: "Ana Lim",
    role: "ADMIN",
    label: "Admin",
    description: "Everything, including refunds, settings and the team.",
  },
  staff: {
    email: "staff@demo.com",
    name: "Paolo Cruz",
    role: "STAFF",
    label: "Staff",
    description: "Orders, products, customers. No refunds or settings.",
  },
  customer: {
    email: "customer@demo.com",
    name: "Camille Reyes",
    role: "CUSTOMER",
    label: "Customer",
    description: "A regular with orders in every stage.",
  },
} as const;

export type DemoAccountKey = keyof typeof demoAccounts;

const demoEmails = new Set<string>(Object.values(demoAccounts).map((account) => account.email));

export function isDemoEmail(email: string): boolean {
  return demoEmails.has(email.trim().toLowerCase());
}

/**
 * Addresses that must never receive mail: demo accounts (demo.com is a real
 * domain we don't own) and the reserved example domains used by the seed.
 */
export function isUndeliverableEmail(email: string): boolean {
  const domain = email.trim().toLowerCase().split("@")[1] ?? "";
  return isDemoEmail(email) || /(^|\.)example\.(com|net|org)$/.test(domain);
}

/**
 * The demo sign-ins are public, so on the live site the demo staff and admin
 * can open every admin page but not save anything (no edits, refunds or
 * invite emails). On for Vercel production; DEMO_READ_ONLY=true or false
 * overrides that anywhere. The demo customer can always shop and check out.
 */
export function demoAdminIsReadOnly(vercelEnv: string | undefined, flag: string | undefined): boolean {
  if (flag === "true") return true;
  if (flag === "false") return false;
  return vercelEnv === "production";
}

export const DEMO_READ_ONLY_MESSAGE = "Demo accounts can look around but can't save changes.";
