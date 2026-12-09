import { loadEnvConfig } from "@next/env";

import { createDb } from "../src/db/client";
import { DEMO_USERS } from "../src/features/auth/demo-users";
import { seedDemoUsers } from "../src/features/auth/seed";
import { createAuth } from "../src/features/auth/server";
import { seedDemoCatalogue } from "../src/features/staff/seed";
import { parseEnv } from "../src/lib/env";

async function main() {
  loadEnvConfig(process.cwd(), true);

  const password = process.env.SEED_PASSWORD;
  if (!password) throw new Error("Set SEED_PASSWORD before seeding.");

  const env = parseEnv(process.env);
  const db = createDb(env.DATABASE_URL);
  try {
    // Nothing is emailed to the demo addresses.
    const auth = createAuth(db, env, { mailer: { send: async () => {} } });
    await seedDemoUsers(db, auth, password);
    await seedDemoCatalogue(db);
    console.log(`Demo accounts ready:\n${DEMO_USERS.map((u) => `  ${u.email}`).join("\n")}`);
  } finally {
    await db.$client.end();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
