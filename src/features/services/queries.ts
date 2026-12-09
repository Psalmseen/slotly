import "server-only";

import { z } from "zod";

import { getDb } from "@/db";
import { requireRole } from "@/features/auth/session";
import { findService, listServices } from "./service";

export async function getServices() {
  await requireRole("admin");
  return listServices(getDb());
}

export async function getService(id: string) {
  await requireRole("admin");
  return z.uuid().safeParse(id).success ? findService(getDb(), id) : undefined;
}
