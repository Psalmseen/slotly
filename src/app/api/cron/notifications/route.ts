import { deliverPending } from "@/features/notifications/run";
import { isCronRequest } from "@/lib/cron";
import { parseEnv } from "@/lib/env";

// Called on a schedule to send reminders and retry failures.
export async function GET(request: Request) {
  if (!isCronRequest(request, parseEnv(process.env).CRON_SECRET)) {
    return new Response("Unauthorized", { status: 401 });
  }
  return Response.json(await deliverPending());
}
