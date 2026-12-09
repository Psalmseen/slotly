import "server-only";

import { getDb } from "@/db";
import { parseEnv } from "@/lib/env";
import { deliverDue } from "./deliver";
import { createMailer } from "./mailer";

export function deliverPending() {
  const env = parseEnv(process.env);
  return deliverDue(getDb(), createMailer(env), {
    appUrl: env.BETTER_AUTH_URL,
    from: env.EMAIL_FROM,
  });
}
