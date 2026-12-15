import { z } from "zod";

export const MAX_TAGS_PER_CUSTOMER = 12;
export const SUGGESTED_TAGS = ["VIP", "Wholesale", "At risk"] as const;

/** "  gift   buyer " → "gift buyer". Letters (any script), digits, spaces and hyphens. */
export const tagSchema = z
  .string()
  .trim()
  .transform((value) => value.replace(/\s+/g, " "))
  .pipe(
    z
      .string()
      .min(2, "Use at least 2 characters.")
      .max(24, "Keep tags under 24 characters.")
      .regex(/^[\p{L}\p{N}][\p{L}\p{N} -]*$/u, "Use letters, numbers, spaces and hyphens."),
  );

export const customerIdSchema = z.string().min(1).max(64);

export const tagChangeSchema = z.object({
  customerIds: z.array(customerIdSchema).min(1, "Select at least one customer.").max(100),
  tag: tagSchema,
});

export const customerNoteSchema = z.object({
  customerId: customerIdSchema,
  body: z.string().trim().min(1, "Write a note first.").max(2000, "Keep notes under 2,000 characters."),
});

/**
 * Staff mentioned in a note: "@" followed by their full name, matched
 * case-insensitively and not as part of a longer word. Longer names win, so
 * "@Paolo Cruz" doesn't also mention a "Paolo". The server resolves mentions
 * from the text, so they can't be forged.
 */
export function mentionedStaff<T extends { id: string; name: string }>(body: string, staff: T[]): T[] {
  const lower = body.toLowerCase();
  const wordChar = /[\p{L}\p{N}]/u;
  const taken: [number, number][] = [];
  const found = new Set<T>();
  for (const member of [...staff].sort((a, b) => b.name.length - a.name.length)) {
    const needle = `@${member.name.toLowerCase()}`;
    for (let index = lower.indexOf(needle); index !== -1; index = lower.indexOf(needle, index + 1)) {
      const end = index + needle.length;
      const before = index === 0 ? "" : (lower[index - 1] ?? "");
      const after = lower[end] ?? "";
      if (wordChar.test(before) || wordChar.test(after)) continue;
      if (taken.some(([from, to]) => index >= from && index < to)) continue;
      taken.push([index, end]);
      found.add(member);
    }
  }
  return staff.filter((member) => found.has(member));
}
