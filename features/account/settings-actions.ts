"use server";

import { APIError } from "better-auth/api";
import { headers } from "next/headers";

import { auth } from "@/lib/auth/server";
import { fail, ok, type Result } from "@/lib/result";
import {
  changePasswordSchema,
  type DeleteAccountInput,
  deleteAccountSchema,
  profileSchema,
} from "@/lib/validations/auth";

import { accountLock, accountLockMessages, confirmsDeletion } from "./deletion";
import { accountActor } from "./guard";
import { hasPassword } from "./queries";

/**
 * Profile, password and account deletion. Each goes through Better Auth's own
 * endpoint on the server, so its session checks, password verification and
 * the guards in lib/auth/server.ts all apply.
 */

const isWrongPassword = (error: unknown) =>
  error instanceof APIError && /invalid password/i.test(error.message);

const messageOf = (error: unknown, fallback: string) =>
  error instanceof APIError && error.message ? error.message : fallback;

export async function updateProfile(input: { name: string }): Promise<Result<{ name: string }, "name">> {
  const actor = await accountActor();
  if (actor.error !== undefined) return fail(actor.error);
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? "Check your name";
    return fail(message, { name: [message] });
  }
  if (accountLock(actor.user, "credentials") === "demo") return fail(accountLockMessages.demo);

  try {
    await auth.api.updateUser({ body: { name: parsed.data.name }, headers: await headers() });
  } catch (error) {
    return fail(messageOf(error, "We couldn’t save your name. Try again."));
  }
  return ok({ name: parsed.data.name });
}

type PasswordField = "currentPassword" | "newPassword";

export async function changePassword(input: {
  currentPassword: string;
  newPassword: string;
}): Promise<Result<null, PasswordField>> {
  const actor = await accountActor();
  if (actor.error !== undefined) return fail(actor.error);
  const parsed = changePasswordSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Partial<Record<PasswordField, string[]>> = {};
    for (const issue of parsed.error.issues) {
      const field = issue.path[0];
      if (field === "currentPassword" || field === "newPassword")
        (fieldErrors[field] ??= []).push(issue.message);
    }
    return fail("Check the highlighted fields.", fieldErrors);
  }
  if (accountLock(actor.user, "credentials") === "demo") return fail(accountLockMessages.demo);
  if (!(await hasPassword(actor.user.id)))
    return fail("You sign in with Google, so there’s no password to change.");

  try {
    await auth.api.changePassword({
      body: { ...parsed.data, revokeOtherSessions: true },
      headers: await headers(),
    });
  } catch (error) {
    if (isWrongPassword(error)) {
      const message = "That isn’t your current password";
      return fail(message, { currentPassword: [message] });
    }
    return fail(messageOf(error, "We couldn’t change your password. Try again."));
  }
  return ok(null);
}

type DeleteField = "confirmEmail" | "password";

export async function deleteAccount(input: DeleteAccountInput): Promise<Result<null, DeleteField>> {
  const actor = await accountActor();
  if (actor.error !== undefined) return fail(actor.error);
  const lock = accountLock(actor.user, "delete");
  if (lock) return fail(accountLockMessages[lock]);

  const parsed = deleteAccountSchema.safeParse(input);
  if (!parsed.success || !confirmsDeletion(parsed.data.confirmEmail, actor.user.email)) {
    const message = "Type the email address you sign in with, exactly";
    return fail(message, { confirmEmail: [message] });
  }
  const needsPassword = await hasPassword(actor.user.id);
  if (needsPassword && !parsed.data.password) {
    const message = "Enter your password to confirm";
    return fail(message, { password: [message] });
  }

  try {
    await auth.api.deleteUser({
      body: needsPassword ? { password: parsed.data.password } : {},
      headers: await headers(),
    });
  } catch (error) {
    if (isWrongPassword(error)) {
      const message = "That password isn’t right";
      return fail(message, { password: [message] });
    }
    return fail(messageOf(error, "We couldn’t delete your account. Try again, or write to us."));
  }
  return ok(null);
}
