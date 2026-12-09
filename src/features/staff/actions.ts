"use server";

import { refresh } from "next/cache";
import { z } from "zod";

import { getDb } from "@/db";
import { requireRole } from "@/features/auth/session";
import { runForm, type FormState } from "@/lib/form";
import { addStaffSchema, staffServicesSchema } from "./schema";
import { addStaffByEmail, removeStaff, setStaffServices } from "./service";

export async function addStaffAction(previous: FormState, formData: FormData) {
  await requireRole("admin");
  const state = await runForm({
    previous,
    formData,
    schema: addStaffSchema,
    success: "Staff member added.",
    run: async ({ email }) => {
      await addStaffByEmail(getDb(), email);
    },
  });
  refresh();
  return state;
}

export async function setStaffServicesAction(previous: FormState, formData: FormData) {
  await requireRole("admin");
  const state = await runForm({
    previous,
    formData,
    schema: staffServicesSchema,
    lists: ["serviceIds"],
    success: "Services saved.",
    run: ({ staffId, serviceIds }) => setStaffServices(getDb(), staffId, serviceIds),
  });
  refresh();
  return state;
}

export async function removeStaffAction(previous: FormState, formData: FormData) {
  await requireRole("admin");
  const state = await runForm({
    previous,
    formData,
    schema: z.object({ staffId: z.uuid() }),
    success: "Removed from staff.",
    run: ({ staffId }) => removeStaff(getDb(), staffId),
  });
  refresh();
  return state;
}
