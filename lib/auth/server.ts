import "server-only";

import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError, createAuthMiddleware, getSessionFromCtx } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { eq } from "drizzle-orm";

import { db } from "@/db/client";
import { accountLock, accountLockMessages } from "@/features/account/deletion";
import { isRole } from "@/lib/auth/permissions";
import { DEMO_PASSWORD, isDemoEmail, isUndeliverableEmail } from "@/lib/auth/demo";
import { accounts, sessions, signInEvents, users, verifications } from "@/db/schema";
import { passwordResetEmail } from "@/lib/email/messages";
import { sendEmail } from "@/lib/email/send";
import { env, isServiceConfigured, serviceEnv } from "@/lib/env";
import { clientIp, rateLimit, retryMessage } from "@/lib/rate-limit";
import {
  forgotPasswordSchema,
  registerSchema,
  resetPasswordSchema,
  signInSchema,
} from "@/lib/validations/auth";

const authEnv = serviceEnv("auth");
const google = isServiceConfigured("google") ? serviceEnv("google") : null;

/** Auth endpoints that are rate limited per IP, and the schema each body must pass. */
const guardedPaths = {
  "/sign-in/email": signInSchema,
  "/sign-up/email": registerSchema,
  "/request-password-reset": forgotPasswordSchema,
  "/reset-password": resetPasswordSchema,
} as const;

/** Signed-in account changes, guarded in the hook below. */
const accountPaths = new Set(["/update-user", "/change-password", "/delete-user"]);

function firstIssue(error: { issues: { message: string }[] }): string {
  return error.issues[0]?.message ?? "Check the form and try again.";
}

export const auth = betterAuth({
  appName: "Nord & Clay",
  baseURL: authEnv.BETTER_AUTH_URL,
  secret: authEnv.BETTER_AUTH_SECRET,
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: { user: users, session: sessions, account: accounts, verification: verifications },
  }),
  user: {
    additionalFields: {
      // Never settable from sign-up: input is false, so a client can't register as ADMIN.
      role: { type: "string", required: false, defaultValue: "CUSTOMER", input: false },
    },
    // Deleted at once after the password check; orders stay for the store's records (user id set to null).
    deleteUser: {
      enabled: true,
      beforeDelete: async (user) => {
        const role = "role" in user && isRole(user.role) ? user.role : "CUSTOMER";
        const lock = accountLock({ email: user.email, role }, "delete");
        if (lock) throw new APIError("FORBIDDEN", { message: accountLockMessages[lock] });
      },
    },
  },
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 72,
    autoSignIn: true,
    revokeSessionsOnPasswordReset: true,
    resetPasswordTokenExpiresIn: 60 * 60,
    sendResetPassword: async ({ user, url }) => {
      if (isUndeliverableEmail(user.email)) {
        // Seeded customers use reserved example.* domains; log the link so the flow can still be tested.
        console.warn(`[auth] Password reset for ${user.email} (not emailed): ${url}`);
        return;
      }
      await sendEmail({ to: user.email, ...(await passwordResetEmail(user.name, url)) });
    },
  },
  socialProviders: google
    ? { google: { clientId: google.GOOGLE_CLIENT_ID, clientSecret: google.GOOGLE_CLIENT_SECRET } }
    : {},
  session: {
    expiresIn: 60 * 60 * 24 * 30,
    updateAge: 60 * 60 * 24,
    // Signed cookie cache: most requests skip the session lookup for 5 minutes.
    cookieCache: { enabled: true, maxAge: 5 * 60 },
  },
  // One limiter for the whole app (lib/rate-limit.ts), applied in the hook below.
  rateLimit: { enabled: false },
  advanced: {
    useSecureCookies: env.NODE_ENV === "production",
    database: { generateId: () => crypto.randomUUID() },
  },
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (accountPaths.has(ctx.path)) {
        // Profile, password and deletion requests: limited per user, and never on shared demo accounts.
        const current = await getSessionFromCtx(ctx);
        if (!current) return;
        const limited = await rateLimit("sensitive", `${ctx.path}:${current.user.id}`);
        if (!limited.success) {
          throw new APIError("TOO_MANY_REQUESTS", { message: retryMessage(limited.retryAfter) });
        }
        if (isDemoEmail(current.user.email))
          throw new APIError("FORBIDDEN", { message: accountLockMessages.demo });
        return;
      }

      const schema = guardedPaths[ctx.path as keyof typeof guardedPaths];
      if (!schema) return;

      const ip = ctx.request ? clientIp(ctx.request.headers) : "unknown";
      const limited = await rateLimit("auth", `${ctx.path}:${ip}`);
      if (!limited.success) {
        throw new APIError("TOO_MANY_REQUESTS", { message: retryMessage(limited.retryAfter) });
      }

      // Same Zod schemas as the forms: the server never trusts client-side validation.
      const parsed = schema.safeParse(ctx.body);
      if (!parsed.success) {
        throw new APIError("BAD_REQUEST", { message: firstIssue(parsed.error) });
      }

      // Demo accounts are shared by every visitor: their passwords stay fixed.
      if (
        ctx.path === "/request-password-reset" &&
        "email" in parsed.data &&
        isDemoEmail(parsed.data.email)
      ) {
        throw new APIError("FORBIDDEN", {
          message: `Demo account passwords can’t be changed. Sign in with ${DEMO_PASSWORD}.`,
        });
      }
    }),
  },
  databaseHooks: {
    session: {
      create: {
        // Feeds "last seen" and the login entries on the CRM activity timeline.
        after: async (session) => {
          const now = new Date();
          await db.update(users).set({ lastSeenAt: now }).where(eq(users.id, session.userId));
          await db.insert(signInEvents).values({ userId: session.userId, createdAt: now });
        },
      },
    },
  },
  // nextCookies must be last: it lets Server Actions set auth cookies.
  plugins: [nextCookies()],
});

export type AuthSession = typeof auth.$Infer.Session;

export const googleSignInEnabled = google !== null;
