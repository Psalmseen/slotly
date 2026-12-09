import { redirect } from "next/navigation";

import { ROLE_HOME } from "@/features/auth/roles";
import { getCurrentUser } from "@/features/auth/session";

// Sends a signed-in user to the area for their role.
export async function GET() {
  const user = await getCurrentUser();
  redirect(user ? ROLE_HOME[user.role] : "/sign-in");
}
