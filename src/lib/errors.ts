/** A broken business rule. Its message is written to be shown to the user. */
export class DomainError extends Error {}

/** True when Postgres rejected a query with this SQLSTATE code. Drizzle wraps the original error. */
export function hasPgCode(error: unknown, code: string): boolean {
  if (typeof error !== "object" || error === null) return false;
  if ("code" in error && error.code === code) return true;
  return "cause" in error && hasPgCode(error.cause, code);
}

export const PG_EXCLUSION_VIOLATION = "23P01";
export const PG_DEADLOCK_DETECTED = "40P01";
