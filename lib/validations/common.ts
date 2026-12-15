import { z } from "zod";

/**
 * Field schemas shared by client forms and Server Actions. Messages say what
 * is wrong and how to fix it.
 */

/** Trims and collapses runs of whitespace to a single space. */
export const normalizeText = (value: string): string => value.trim().replace(/\s+/g, " ");

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, "Enter your email address")
  .max(254, "Email addresses can be at most 254 characters")
  .pipe(z.email("Enter an email address like name@example.com"));

export const passwordSchema = z
  .string()
  .min(8, "Use at least 8 characters")
  .max(72, "Use 72 characters or fewer")
  .regex(/\p{L}/u, "Include at least one letter")
  .regex(/\d/, "Include at least one number");

export const nameSchema = z
  .string()
  .transform(normalizeText)
  .pipe(
    z
      .string()
      .min(1, "Enter your name")
      .min(2, "Enter at least 2 characters")
      .max(60, "Use 60 characters or fewer")
      .regex(/^[\p{L}\p{M}' -]+$/u, "Use letters, spaces, hyphens and apostrophes only"),
  );

/** A hidden field bots fill in and people never see. Any value fails validation. */
export const honeypotSchema = z.string().max(0, "Leave this field empty").optional();

export type PasswordStrength = 0 | 1 | 2 | 3 | 4;

/**
 * A simple, explainable strength score for the live meter: length plus
 * character variety. Server-side rules are enforced by passwordSchema.
 */
export function passwordStrength(password: string): PasswordStrength {
  if (password.length === 0) return 0;
  let score = 0;
  if (password.length >= 8) score += 1;
  if (password.length >= 12) score += 1;
  if (/\p{L}/u.test(password) && /\d/.test(password)) score += 1;
  if (/[^\p{L}\d]/u.test(password) || (/\p{Lu}/u.test(password) && /\p{Ll}/u.test(password))) score += 1;
  return Math.min(score, 4) as PasswordStrength;
}
