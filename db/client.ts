import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

import * as schema from "./schema/index.ts";

/**
 * One Postgres driver (node-postgres) for both local Docker Postgres and Neon.
 *
 * This file has no `server-only` import so CLI scripts (seed, reset) can use
 * it. App code reaches the database only through server-only modules:
 * `lib/auth/server.ts` for Better Auth, and in
 * `features/*` (`queries.ts` for reads, `actions.ts` for Server Actions),
 * which validate input and check authorization before touching it.
 */

function createPool(): Pool {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error(
      "DATABASE_URL is not set. Start Postgres with `docker compose up -d` and copy .env.example to .env.local.",
    );
  }
  return new Pool({ connectionString, max: process.env.NODE_ENV === "production" ? 10 : 5 });
}

// Reuse one pool across hot reloads in development.
const globalForDb = globalThis as unknown as { nordClayPool?: Pool };
export const pool = globalForDb.nordClayPool ?? createPool();
if (process.env.NODE_ENV !== "production") globalForDb.nordClayPool = pool;

export const db = drizzle(pool, { schema, casing: "snake_case" });

export type Database = typeof db;
export type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];
