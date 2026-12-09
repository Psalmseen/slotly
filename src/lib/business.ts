import "server-only";

import { parseEnv } from "./env";

export function getBusiness() {
  const env = parseEnv(process.env);
  return { timeZone: env.BUSINESS_TIMEZONE, currency: env.BUSINESS_CURRENCY };
}
