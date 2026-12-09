import { getDb } from "@/db";
import { createAuth } from "@/features/auth/server";
import { resetDemo } from "@/features/demo/reset";
import { isCronRequest } from "@/lib/cron";
import { parseEnv } from "@/lib/env";

// Erases all data and re-seeds. Exists only on a demo deployment.
export async function POST(request: Request) {
  const env = parseEnv(process.env);
  if (env.DEMO_MODE !== "true") return new Response("Not found", { status: 404 });
  if (!isCronRequest(request, env.CRON_SECRET)) {
    return new Response("Unauthorized", { status: 401 });
  }

  const auth = createAuth(getDb(), env, { mailer: { send: async () => {} } });
  await resetDemo(getDb(), auth, env.SEED_PASSWORD!, env.BUSINESS_TIMEZONE);
  return Response.json({ reset: true });
}
