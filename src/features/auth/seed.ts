import { eq } from "drizzle-orm";

import type { Db } from "../../db/client";
import { user } from "../../db/schema";
import { DEMO_USERS } from "./demo-users";
import type { createAuth } from "./server";

/** Creates any missing demo account and resets each one's role. Safe to run again. */
export async function seedDemoUsers(db: Db, auth: ReturnType<typeof createAuth>, password: string) {
  for (const { name, email, role } of DEMO_USERS) {
    const existing = await db.query.user.findFirst({ where: eq(user.email, email) });
    // Sign-up goes through Better Auth so the password is hashed the way sign-in expects.
    if (!existing) await auth.api.signUpEmail({ body: { name, email, password } });
    // Demo addresses cannot receive mail, so they are marked as confirmed.
    await db.update(user).set({ role, emailVerified: true }).where(eq(user.email, email));
  }
}
