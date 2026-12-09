import { getAuth } from "@/features/auth/auth";
import { DEMO_USERS } from "@/features/auth/demo-users";
import { ROLE_HOME } from "@/features/auth/roles";
import { parseEnv } from "@/lib/env";

/**
 * One-click sign-in for the demo accounts. The password stays on the server, so visitors cannot
 * change it.
 */
export async function POST(request: Request) {
  const env = parseEnv(process.env);
  if (env.DEMO_MODE !== "true") return new Response("Not found", { status: 404 });

  // A form on another site must not be able to sign a visitor in.
  if (request.headers.get("origin") !== new URL(env.BETTER_AUTH_URL).origin) {
    return new Response("Forbidden", { status: 403 });
  }

  const role = (await request.formData()).get("role");
  const demo = DEMO_USERS.find((candidate) => candidate.role === role);
  if (!demo) return new Response("Unknown account", { status: 400 });

  const signedIn = await getAuth().api.signInEmail({
    body: { email: demo.email, password: env.SEED_PASSWORD! },
    headers: request.headers,
    asResponse: true,
  });

  const headers = new Headers({
    location: signedIn.ok ? ROLE_HOME[demo.role] : "/sign-in?demo=unavailable",
  });
  for (const cookie of signedIn.headers.getSetCookie()) headers.append("set-cookie", cookie);
  return new Response(null, { status: 303, headers });
}
