"use client";

import { inferAdditionalFields } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

import type { auth } from "./server";

/** Browser-side auth client. Same origin, so no baseURL is needed. */
export const authClient = createAuthClient({
  // Types only: lets the client see `user.role`.
  plugins: [inferAdditionalFields<typeof auth>()],
});

/** Turns Better Auth error codes into messages that say what to do next. */
export function authErrorMessage(error: { code?: string; message?: string; status?: number } | null): string {
  if (!error) return "Something went wrong. Try again.";
  switch (error.code) {
    case "INVALID_EMAIL_OR_PASSWORD":
      return "That email and password don’t match. Check both, or reset your password.";
    case "USER_ALREADY_EXISTS":
    case "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL":
      return "An account with this email already exists. Sign in instead, or reset your password.";
    case "INVALID_TOKEN":
      return "This reset link has expired or was already used. Request a new one.";
    case "PASSWORD_TOO_SHORT":
      return "Use at least 8 characters.";
    case "PASSWORD_TOO_LONG":
      return "Use 72 characters or fewer.";
    default:
      if (error.status === 429) return error.message ?? "Too many attempts. Wait a minute and try again.";
      return error.message ?? "Something went wrong. Try again.";
  }
}
