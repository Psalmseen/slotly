import { Client } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { parseEnv } from "@/lib/env";

// Runs against a real, migrated Postgres.
describe("database", () => {
  const client = new Client({ connectionString: parseEnv(process.env).DATABASE_URL });

  beforeAll(() => client.connect());
  afterAll(() => client.end());

  it("has btree_gist, which the booking overlap constraint needs", async () => {
    const { rows } = await client.query("select 1 from pg_extension where extname = 'btree_gist'");
    expect(rows).toHaveLength(1);
  });
});
