import { parsePhoneNumberFromString } from "libphonenumber-js/min";
import { z } from "zod";

import { nameSchema, normalizeText } from "./common";

/** Countries the shop delivers to. One for now; the select is ready for more. */
export const shippingCountries = [{ code: "PH", name: "Philippines" }] as const;
export type ShippingCountry = (typeof shippingCountries)[number]["code"];

/** Philippine provinces and regions people write on parcels, for the province field's suggestions. */
export const phProvinces = [
  "Metro Manila",
  "Abra",
  "Agusan del Norte",
  "Agusan del Sur",
  "Aklan",
  "Albay",
  "Antique",
  "Apayao",
  "Aurora",
  "Basilan",
  "Bataan",
  "Batanes",
  "Batangas",
  "Benguet",
  "Biliran",
  "Bohol",
  "Bukidnon",
  "Bulacan",
  "Cagayan",
  "Camarines Norte",
  "Camarines Sur",
  "Camiguin",
  "Capiz",
  "Catanduanes",
  "Cavite",
  "Cebu",
  "Cotabato",
  "Davao de Oro",
  "Davao del Norte",
  "Davao del Sur",
  "Davao Occidental",
  "Davao Oriental",
  "Dinagat Islands",
  "Eastern Samar",
  "Guimaras",
  "Ifugao",
  "Ilocos Norte",
  "Ilocos Sur",
  "Iloilo",
  "Isabela",
  "Kalinga",
  "La Union",
  "Laguna",
  "Lanao del Norte",
  "Lanao del Sur",
  "Leyte",
  "Maguindanao",
  "Marinduque",
  "Masbate",
  "Misamis Occidental",
  "Misamis Oriental",
  "Mountain Province",
  "Negros Occidental",
  "Negros Oriental",
  "Northern Samar",
  "Nueva Ecija",
  "Nueva Vizcaya",
  "Occidental Mindoro",
  "Oriental Mindoro",
  "Palawan",
  "Pampanga",
  "Pangasinan",
  "Quezon",
  "Quirino",
  "Rizal",
  "Romblon",
  "Samar",
  "Sarangani",
  "Siquijor",
  "Sorsogon",
  "South Cotabato",
  "Southern Leyte",
  "Sultan Kudarat",
  "Sulu",
  "Surigao del Norte",
  "Surigao del Sur",
  "Tarlac",
  "Tawi-Tawi",
  "Zambales",
  "Zamboanga del Norte",
  "Zamboanga del Sur",
  "Zamboanga Sibugay",
] as const;

/**
 * A Philippine phone number in any common format (09171234567, 0917 123 4567,
 * +63 917 123 4567), stored as E.164 (+639171234567).
 */
export const phoneSchema = z
  .string()
  .trim()
  .min(1, "Enter a phone number for the courier")
  .transform((value, context) => {
    const phone = parsePhoneNumberFromString(value, "PH");
    if (!phone || !phone.isValid() || phone.country !== "PH") {
      context.addIssue({
        code: "custom",
        message: "Enter a Philippine number like 0917 123 4567 or +63 917 123 4567",
      });
      return z.NEVER;
    }
    return phone.number;
  });

/** +639171234567 → +63 917 123 4567, for display. */
export function formatPhone(e164: string): string {
  return parsePhoneNumberFromString(e164)?.formatInternational() ?? e164;
}

const text = (label: string, max: number) =>
  z
    .string()
    .transform(normalizeText)
    .pipe(z.string().min(1, `Enter the ${label}`).max(max, `Use ${max} characters or fewer`));

export const addressSchema = z.object({
  label: z
    .string()
    .transform(normalizeText)
    .pipe(z.string().max(30, "Use 30 characters or fewer"))
    .optional(),
  fullName: nameSchema,
  phone: phoneSchema,
  line1: text("street address", 100),
  line2: z
    .string()
    .transform(normalizeText)
    .pipe(z.string().max(100, "Use 100 characters or fewer"))
    .optional(),
  city: text("city or municipality", 60),
  province: text("province", 60),
  postalCode: z
    .string()
    .trim()
    .regex(/^\d{4}$/, "Philippine postal codes are 4 digits, like 1100"),
  country: z.enum(["PH"], { error: "We only ship within the Philippines for now" }),
  isDefault: z.boolean().optional(),
});

export type AddressInput = z.input<typeof addressSchema>;
export type AddressValues = z.output<typeof addressSchema>;
