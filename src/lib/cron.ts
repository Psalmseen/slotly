import { createHash, timingSafeEqual } from "node:crypto";

const digest = (value: string) => createHash("sha256").update(value).digest();

/** Whether a request carries the scheduler's secret. Always false when none is configured. */
export function isCronRequest(request: Request, secret: string | undefined) {
  const given = request.headers.get("authorization") ?? "";
  // Hashing first gives equal lengths, so the comparison takes the same time for any input.
  return Boolean(secret) && timingSafeEqual(digest(given), digest(`Bearer ${secret}`));
}
