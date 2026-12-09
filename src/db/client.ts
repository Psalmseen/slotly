// Free of Next.js imports so scripts and tests can use it. App code uses `getDb` from "@/db".
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

import * as schema from "./schema";

export function createDb(connectionString: string) {
  const pool = new Pool({ connectionString, connectionTimeoutMillis: 5_000 });
  return drizzle({ client: pool, schema, casing: "snake_case" });
}

export type Db = ReturnType<typeof createDb>;
