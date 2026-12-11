import { connection } from "next/server";

import { Icon, IconTile, type IconName } from "@/components/icon";
import { liftClass, noticeClass } from "@/components/ui";
import { DEMO_USERS } from "@/features/auth/demo-users";
import type { Role } from "@/features/auth/roles";
import { parseEnv } from "@/lib/env";

const ABOUT: Record<Role, { icon: IconName; can: string }> = {
  admin: { icon: "users", can: "Manage services and staff" },
  staff: { icon: "calendar", can: "Run the day's calendar" },
  customer: { icon: "user", can: "Book and reschedule" },
};

/** `compact` stacks the choices, for the narrow sign-in column. */
export async function DemoLogins({ compact }: { compact?: boolean }) {
  // Read the setting when the page is requested, not when it is built.
  await connection();
  if (parseEnv(process.env).DEMO_MODE !== "true") return null;

  return (
    <section
      aria-labelledby="demo-heading"
      className={`flex flex-col gap-4 ${compact ? "border-line border-t pt-6" : ""}`}
    >
      <div className={compact ? "" : "text-center"}>
        <h2
          id="demo-heading"
          className={compact ? "font-semibold" : "text-3xl font-bold tracking-tight"}
        >
          Try the demo
        </h2>
        <p className="text-muted mt-1 text-sm">One click, no password. Data resets every night.</p>
      </div>
      <form
        action="/api/demo/sign-in"
        method="post"
        className={`grid gap-3 ${compact ? "" : "sm:grid-cols-3"}`}
      >
        {DEMO_USERS.map(({ role }) => (
          <button
            key={role}
            name="role"
            value={role}
            className={`${liftClass} flex items-center gap-3 text-left ${compact ? "p-3" : "p-5"}`}
          >
            <IconTile name={ABOUT[role].icon} />
            <span className="flex-1">
              <span className="block text-sm font-semibold">Sign in as {role}</span>
              <span className="text-muted block text-xs">{ABOUT[role].can}</span>
            </span>
            <Icon name="chevron" className="text-muted size-4" />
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
    <p className={noticeClass}>
      This is a public demo: anyone can sign in as the admin and see what you enter. Use made-up
      details.
    </p>
  );
}
