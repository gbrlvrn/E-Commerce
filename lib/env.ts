import { z } from "zod";

/**
 * Environment validation.
 *
 * - `env` (core variables) is parsed at boot: next.config.ts imports this file,
 *   so `next dev` and `next build` fail fast with a readable message.
 * - Each external service has its own schema, parsed on first use through
 *   `serviceEnv("stripe")`. The app runs locally before every service is set
 *   up, and a missing key names the exact variable instead of failing deep
 *   inside an SDK.
 * - On Vercel production deployments required services are checked at boot.
 *   Google sign-in and email delivery are optional.
 *
 * Server-only values must never be read in client components. Public values
 * (NEXT_PUBLIC_*) are inlined at build time by Next.js.
 */

const url = z.url();
const nonEmpty = z.string().trim().min(1);

const coreSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  NEXT_PUBLIC_SITE_URL: url.default("http://localhost:3000"),
  NEXT_PUBLIC_CURRENCY: z
    .string()
    .regex(/^[A-Z]{3}$/, "Use a 3-letter ISO 4217 code, such as PHP or USD")
    .default("PHP"),
  VERCEL_ENV: z.enum(["development", "preview", "production"]).optional(),
  // Demo staff and admin can look but not save. Default: on for Vercel production only.
  // An empty value (as copied from .env.example) means unset.
  DEMO_READ_ONLY: z.preprocess(
    (value) => (value === "" ? undefined : value),
    z.enum(["true", "false"]).optional(),
  ),
});

export const serviceSchemas = {
  database: z.object({
    DATABASE_URL: url.refine((value) => value.startsWith("postgres"), {
      message: "Must be a postgres:// or postgresql:// connection string",
    }),
  }),
  auth: z.object({
    BETTER_AUTH_SECRET: nonEmpty.min(32, "Generate at least 32 characters, e.g. `openssl rand -base64 32`"),
    BETTER_AUTH_URL: url,
  }),
  /** Optional everywhere: the Google button only renders when this block is configured. */
  google: z.object({
    GOOGLE_CLIENT_ID: nonEmpty,
    GOOGLE_CLIENT_SECRET: nonEmpty,
  }),
  stripe: z.object({
    STRIPE_SECRET_KEY: nonEmpty.startsWith("sk_", "Stripe secret keys start with sk_"),
    STRIPE_WEBHOOK_SECRET: nonEmpty.startsWith("whsec_", "Stripe webhook secrets start with whsec_"),
  }),
  email: z.object({
    RESEND_API_KEY: nonEmpty.startsWith("re_", "Resend API keys start with re_"),
    EMAIL_FROM: nonEmpty,
  }),
  rateLimit: z.object({
    UPSTASH_REDIS_REST_URL: url,
    UPSTASH_REDIS_REST_TOKEN: nonEmpty,
  }),
  blob: z.object({
    BLOB_READ_WRITE_TOKEN: nonEmpty,
  }),
  cron: z.object({
    CRON_SECRET: nonEmpty.min(16),
  }),
} as const;

export type Service = keyof typeof serviceSchemas;
export type ServiceEnv<S extends Service> = z.infer<(typeof serviceSchemas)[S]>;

function formatIssues(scope: string, error: z.ZodError): string {
  const lines = error.issues.map((issue) => `  - ${issue.path.join(".") || "(root)"}: ${issue.message}`);
  return `Invalid or missing environment variables for ${scope}:\n${lines.join("\n")}\nSee .env.example for descriptions.`;
}

function parseCore() {
  const parsed = coreSchema.safeParse(process.env);
  if (!parsed.success) {
    throw new Error(formatIssues("core", parsed.error));
  }
  return parsed.data;
}

export const env = parseCore();

const serviceCache = new Map<Service, unknown>();

export function serviceEnv<S extends Service>(service: S): ServiceEnv<S> {
  const cached = serviceCache.get(service);
  if (cached) return cached as ServiceEnv<S>;

  const parsed = serviceSchemas[service].safeParse(process.env);
  if (!parsed.success) {
    throw new Error(formatIssues(`"${service}"`, parsed.error));
  }
  serviceCache.set(service, parsed.data);
  return parsed.data as ServiceEnv<S>;
}

/** True when every variable for the service is present and valid. Never throws. */
export function isServiceConfigured(service: Service): boolean {
  return serviceSchemas[service].safeParse(process.env).success;
}

/** Services a production deployment can run without. */
const optionalInProduction = new Set<Service>(["google", "email"]);

/** Called from next.config.ts. Production deployments need every required service configured. */
export function validateEnvAtBoot(): void {
  if (env.VERCEL_ENV !== "production") return;
  for (const service of Object.keys(serviceSchemas) as Service[]) {
    if (!optionalInProduction.has(service)) serviceEnv(service);
  }
}
