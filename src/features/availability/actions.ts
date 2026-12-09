"use server";

import { refresh } from "next/cache";
import { z } from "zod";

import { getDb } from "@/db";
import { requireRole } from "@/features/auth/session";
import { getBusiness } from "@/lib/business";
import { runForm, type FormState } from "@/lib/form";
import { ruleSchema, timeOffSchema } from "./schema";
import { addRule, addTimeOff, removeRule, removeTimeOff } from "./service";

const scheduleEditor = () => requireRole("admin", "staff");

export async function addRuleAction(previous: FormState, formData: FormData) {
  const actor = await scheduleEditor();
  const state = await runForm({
    previous,
    formData,
    schema: ruleSchema,
    success: "Hours added.",
    run: async (rule) => {
      await addRule(getDb(), actor, rule);
    },
  });
  refresh();
  return state;
}

export async function addTimeOffAction(previous: FormState, formData: FormData) {
  const actor = await scheduleEditor();
  const state = await runForm({
    previous,
    formData,
    schema: timeOffSchema,
    success: "Time off added.",
    run: async (input) => {
      await addTimeOff(getDb(), actor, input, getBusiness().timeZone);
    },
  });
  refresh();
  return state;
}

export async function removeRuleAction(formData: FormData) {
  const actor = await scheduleEditor();
  await removeRule(getDb(), actor, z.uuid().parse(formData.get("id")));
  refresh();
}

export async function removeTimeOffAction(formData: FormData) {
  const actor = await scheduleEditor();
  await removeTimeOff(getDb(), actor, z.uuid().parse(formData.get("id")));
  refresh();
}
