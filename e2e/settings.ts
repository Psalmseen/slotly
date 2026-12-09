export const APP_URL = "http://localhost:3200";
export const CRON_SECRET = "end-to-end-only-cron-secret";
export const mailUrl = () => process.env.MAILPIT_URL ?? "http://localhost:8035";

/** A database of its own, next to the development one, because it gets erased. */
export function e2eDatabaseUrl() {
  const url = new URL(process.env.DATABASE_URL ?? "postgresql://slotly:slotly@localhost:5434/x");
  url.pathname = "/slotly_e2e";
  return url.href;
}
