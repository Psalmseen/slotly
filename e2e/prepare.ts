// Creates, migrates and seeds the end-to-end database before the app starts.
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Client } from "pg";

import { createDb } from "../src/db/client";
import { createAuth } from "../src/features/auth/server";
import { resetDemo } from "../src/features/demo/reset";
import { parseEnv } from "../src/lib/env";

async function main() {
  const env = parseEnv(process.env);
  const url = new URL(env.DATABASE_URL);
  const name = url.pathname.slice(1);
  // This script erases data, so it refuses anything but a test database.
  if (!name.endsWith("_e2e")) throw new Error(`Refusing to erase "${name}".`);

  const server = new URL(url);
  server.pathname = "/postgres";
  const client = new Client({ connectionString: server.href });
  await client.connect();
  const { rowCount } = await client.query("select 1 from pg_database where datname = $1", [name]);
  if (!rowCount) await client.query(`create database "${name}"`);
  await client.end();

  const db = createDb(env.DATABASE_URL);
  await migrate(db, { migrationsFolder: "drizzle" });
  const auth = createAuth(db, env, { mailer: { send: async () => {} } });
  await resetDemo(db, auth, env.SEED_PASSWORD!, env.BUSINESS_TIMEZONE);
  await db.$client.end();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
