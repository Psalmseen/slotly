"use server";

import { refresh } from "next/cache";
import { z } from "zod";

import { getDb } from "@/db";
import { requireRole } from "@/features/auth/session";
import { runForm, type FormState } from "@/lib/form";
import { serviceSchema } from "./schema";
import { createService, updateService } from "./service";

export async function createServiceAction(previous: FormState, formData: FormData) {
  await requireRole("admin");
  const state = await runForm({
    previous,
    formData,
    schema: serviceSchema,
    success: "Service added.",
    run: async (input) => {
      await createService(getDb(), input);
    },
  });
  refresh();
  return state;
}

export async function updateServiceAction(previous: FormState, formData: FormData) {
  await requireRole("admin");
  const state = await runForm({
    previous,
    formData,
    schema: serviceSchema.extend({ id: z.uuid() }),
    success: "Service saved.",
    run: ({ id, ...input }) => updateService(getDb(), id, input),
  });
  refresh();
  return state;
}
