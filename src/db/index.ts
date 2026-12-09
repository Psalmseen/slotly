import "server-only";

import { parseEnv } from "@/lib/env";
import { createDb, type Db } from "./client";

// Reused across hot reloads in development, so each reload does not open a new pool.
const globalForDb = globalThis as unknown as { db?: Db };

// Created on first use, so `next build` does not need a database.
export function getDb() {
  return (globalForDb.db ??= createDb(parseEnv(process.env).DATABASE_URL));
}
