import { execSync } from "node:child_process";

import pg from "pg";

import { e2eDatabaseUrl } from "./env";

/**
 * Gives every run a clean store: creates the E2E database if needed, then
 * migrates and seeds it (the seed empties every table first). The app server
 * Playwright starts points at this database, never at the development one.
 */
export default async function globalSetup() {
  const target = new URL(e2eDatabaseUrl());
  const name = target.pathname.slice(1);
  const admin = new URL(target);
  admin.pathname = "/postgres";

  const client = new pg.Client({ connectionString: admin.toString() });
  await client.connect();
  try {
    const exists = await client.query("select 1 from pg_database where datname = $1", [name]);
    if (exists.rowCount === 0) await client.query(`create database "${name}"`);
  } finally {
    await client.end();
  }

  const env = { ...process.env, DATABASE_URL: target.toString() };
  execSync("pnpm db:migrate", { env, stdio: "inherit" });
  execSync("pnpm db:seed", { env, stdio: "inherit" });
}
