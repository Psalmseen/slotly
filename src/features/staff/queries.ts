import "server-only";

import { z } from "zod";

import { getDb } from "@/db";
import { requireRole } from "@/features/auth/session";
import { findStaff, listStaff } from "./service";

export async function getStaffList() {
  await requireRole("admin");
  return listStaff(getDb());
}

export async function getStaffMember(id: string) {
  await requireRole("admin");
  return z.uuid().safeParse(id).success ? findStaff(getDb(), { id }) : undefined;
}

export async function getMyStaffProfile() {
  const user = await requireRole("staff");
  return findStaff(getDb(), { userId: user.id });
}
