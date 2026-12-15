import { z } from "zod";

import { emailSchema, nameSchema, passwordSchema } from "./common";

/*
 * Shared by the auth forms (client) and the Better Auth request hook
 * (server). The server validates the exact JSON the client sends, so field
 * names match Better Auth's request bodies.
 */

export const signInSchema = z.object({
  email: emailSchema,
  // Sign-in doesn't re-check password rules: older passwords may predate them.
  password: z.string().min(1, "Enter your password").max(72, "Passwords are at most 72 characters"),
  rememberMe: z.boolean().optional(),
  callbackURL: z.string().optional(),
});

export const registerSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  password: passwordSchema,
  callbackURL: z.string().optional(),
});

/** The sign-up form adds a confirmation field that never leaves the browser. */
export const registerFormSchema = registerSchema
  .extend({ confirmPassword: z.string().min(1, "Type your password again") })
  .refine((values) => values.password === values.confirmPassword, {
    message: "Passwords don’t match",
    path: ["confirmPassword"],
  });

export const forgotPasswordSchema = z.object({
  email: emailSchema,
  redirectTo: z.string().optional(),
});

export const resetPasswordSchema = z.object({
  newPassword: passwordSchema,
  token: z.string().min(1, "This reset link is incomplete. Request a new one."),
});

export const resetPasswordFormSchema = z
  .object({ newPassword: passwordSchema, confirmPassword: z.string().min(1, "Type your new password again") })
  .refine((values) => values.newPassword === values.confirmPassword, {
    message: "Passwords don’t match",
    path: ["confirmPassword"],
  });

export type SignInValues = z.output<typeof signInSchema>;
export type RegisterFormInput = z.input<typeof registerFormSchema>;
export type RegisterFormValues = z.output<typeof registerFormSchema>;

/* Account settings */

export const profileSchema = z.object({ name: nameSchema });

export const changePasswordSchema = z.object({
  currentPassword: z
    .string()
    .min(1, "Enter your current password")
    .max(72, "Passwords are at most 72 characters"),
  newPassword: passwordSchema,
});

export const changePasswordFormSchema = changePasswordSchema
  .extend({ confirmPassword: z.string().min(1, "Type your new password again") })
  .refine((values) => values.newPassword === values.confirmPassword, {
    message: "Passwords don’t match",
    path: ["confirmPassword"],
  })
  .refine((values) => values.newPassword !== values.currentPassword, {
    message: "Choose a password you haven’t been using",
    path: ["newPassword"],
  });

export const deleteAccountSchema = z.object({
  /** Typed by the customer to confirm: must match the account's email. */
  confirmEmail: z.string().trim().toLowerCase().min(1, "Type your email address to confirm"),
  /** Required for accounts that sign in with a password. */
  password: z.string().max(72).optional(),
});

export type ChangePasswordFormInput = z.input<typeof changePasswordFormSchema>;
export type DeleteAccountInput = z.input<typeof deleteAccountSchema>;
