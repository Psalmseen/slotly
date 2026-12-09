import { createHash, timingSafeEqual } from "node:crypto";

import { deliverPending } from "@/features/notifications/run";
import { parseEnv } from "@/lib/env";

const digest = (value: string) => createHash("sha256").update(value).digest();

// Called on a schedule to send reminders and retry failures.
export async function GET(request: Request) {
  const { CRON_SECRET } = parseEnv(process.env);
  const given = request.headers.get("authorization") ?? "";
  // Hashing first gives equal lengths, so the comparison takes the same time for any input.
  if (!CRON_SECRET || !timingSafeEqual(digest(given), digest(`Bearer ${CRON_SECRET}`))) {
    return new Response("Unauthorized", { status: 401 });
  }
  return Response.json(await deliverPending());
}
