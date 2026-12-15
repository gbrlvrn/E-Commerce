import { isDemoEmail } from "@/lib/auth/demo";
import type { Role } from "@/lib/auth/permissions";

export type AccountLock = "demo" | "staff" | null;

/**
 * Why an account's sign-in details can't be changed or the account deleted
 * here. Demo accounts are shared by every visitor; staff accounts are managed
 * from the admin team page so a store can't lose its last admin by accident.
 */
export function accountLock(
  user: { email: string; role: Role },
  change: "delete" | "credentials",
): AccountLock {
  if (isDemoEmail(user.email)) return "demo";
  if (change === "delete" && user.role !== "CUSTOMER") return "staff";
  return null;
}

export const accountLockMessages: Record<Exclude<AccountLock, null>, string> = {
  demo: "This is a shared demo account, so its details can’t be changed. Create your own account to try this.",
  staff: "Team accounts are removed from the admin’s team page, not here.",
};

/** The typed confirmation must match the account's email, ignoring case and spaces. */
export function confirmsDeletion(typed: string, email: string): boolean {
  return typed.trim().toLowerCase() === email.trim().toLowerCase();
}
