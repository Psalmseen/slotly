// Builds the Better Auth instance. Free of Next.js imports so scripts and tests can use it.
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";

import type { Db } from "../../db/client";
import * as schema from "../../db/schema";
import type { Env } from "../../lib/env";
import { createMailer, type Mailer } from "../notifications/mailer";
import { sendPasswordReset, sendVerification } from "./emails";
import { ROLES } from "./roles";
import { MIN_PASSWORD_LENGTH } from "./schema";

type Options = {
  mailer?: Mailer;
  /** Runs work after the response, so response times do not reveal whether an email was sent. */
  defer?: (work: Promise<unknown>) => void;
};

export function createAuth(db: Db, env: Env, { mailer = createMailer(env), defer }: Options = {}) {
  const { GOOGLE_CLIENT_ID: clientId, GOOGLE_CLIENT_SECRET: clientSecret } = env;

  return betterAuth({
    secret: env.BETTER_AUTH_SECRET,
    baseURL: env.BETTER_AUTH_URL,
    database: drizzleAdapter(db, { provider: "pg", schema }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: MIN_PASSWORD_LENGTH,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: ({ user, url }) =>
        sendPasswordReset(mailer, { to: user.email, name: user.name, url }),
    },
    // Verification is not needed to sign in or book, only to be added as staff.
    emailVerification: {
      sendOnSignUp: true,
      sendVerificationEmail: ({ user, url }) =>
        sendVerification(mailer, { to: user.email, name: user.name, url }),
    },
    // Better Auth's own limits are strict on sign-in, sign-up and anything that sends email.
    rateLimit: {
      enabled: env.RATE_LIMIT ? env.RATE_LIMIT === "on" : process.env.NODE_ENV === "production",
      storage: "database",
    },
    advanced: defer ? { backgroundTasks: { handler: defer } } : undefined,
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
