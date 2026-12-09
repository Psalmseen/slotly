import "server-only";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

import { getAuth } from "./auth";
import { ROLE_HOME, type Role } from "./roles";

/** The signed-in user, read from the database once per request. */
export const getCurrentUser = cache(async () => {
  const session = await getAuth().api.getSession({ headers: await headers() });
  if (!session) return null;
  const { id, name, email, emailVerified, role } = session.user;
  return { id, name, email, emailVerified, role: role as Role };
});

/**
 * The real access check. Call it in every page, Server Action and query that needs a role.
 * Signed-out visitors go to sign-in; other roles go to their own area.
 */
export async function requireRole(...allowed: Role[]) {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  if (!allowed.includes(user.role)) redirect(ROLE_HOME[user.role]);
  return user;
}
