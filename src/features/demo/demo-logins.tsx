import { connection } from "next/server";

import { secondaryButtonClass } from "@/components/ui";
import { DEMO_USERS } from "@/features/auth/demo-users";
import { parseEnv } from "@/lib/env";

export async function DemoLogins() {
  // Read the setting when the page is requested, not when it is built.
  await connection();
  if (parseEnv(process.env).DEMO_MODE !== "true") return null;

  return (
    <section aria-labelledby="demo-heading" className="flex flex-col gap-3 rounded-md border p-4">
      <h2 id="demo-heading" className="font-semibold">
        Try the demo
      </h2>
      <p className="text-sm">One click, no password. Data resets every night.</p>
      <form action="/api/demo/sign-in" method="post" className="flex flex-wrap gap-2">
        {DEMO_USERS.map(({ role }) => (
          <button key={role} name="role" value={role} className={secondaryButtonClass}>
            Sign in as {role}
          </button>
        ))}
      </form>
    </section>
  );
}

/** Warns people not to put real details into a public demo. */
export async function DemoNotice() {
  await connection();
  if (parseEnv(process.env).DEMO_MODE !== "true") return null;

  return (
    <p className="rounded-md border border-amber-600 px-3 py-2 text-sm">
      This is a public demo: anyone can sign in as the admin and see what you enter. Use made-up
      details.
    </p>
  );
}
