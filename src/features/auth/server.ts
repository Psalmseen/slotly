// Builds the Better Auth instance. Free of Next.js imports so scripts and tests can use it.
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";

import type { Db } from "../../db/client";
import * as schema from "../../db/schema";
import type { Env } from "../../lib/env";
import { ROLES } from "./roles";
import { MIN_PASSWORD_LENGTH } from "./schema";

export function createAuth(db: Db, env: Env) {
  const { GOOGLE_CLIENT_ID: clientId, GOOGLE_CLIENT_SECRET: clientSecret } = env;

  return betterAuth({
    secret: env.BETTER_AUTH_SECRET,
    baseURL: env.BETTER_AUTH_URL,
    database: drizzleAdapter(db, { provider: "pg", schema }),
    emailAndPassword: { enabled: true, minPasswordLength: MIN_PASSWORD_LENGTH },
    socialProviders: clientId && clientSecret ? { google: { clientId, clientSecret } } : {},
    user: {
      additionalFields: {
        // `input: false` stops anyone choosing their own role through the API.
        role: { type: [...ROLES], required: false, defaultValue: "customer", input: false },
      },
    },
    telemetry: { enabled: false },
  });
}
