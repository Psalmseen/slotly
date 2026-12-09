"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";

import { getDb } from "@/db";
import { requireRole } from "@/features/auth/session";
import { deliverPending } from "@/features/notifications/run";
import { getBusiness } from "@/lib/business";
import { runForm, type FormState } from "@/lib/form";
import { cancelSchema, createBookingSchema, outcomeSchema, rescheduleSchema } from "./schema";
import { cancelBooking, createBooking, rescheduleBooking, setOutcome } from "./service";

export async function createBookingAction(previous: FormState, formData: FormData) {
  const actor = await requireRole("customer");
  const state = await runForm({
    previous,
    formData,
    schema: createBookingSchema,
    success: "Booked.",
    run: async (input) => {
      await createBooking(getDb(), actor, input, getBusiness().timeZone);
    },
  });
  if (state.success) after(deliverPending);
  if (state.success) redirect("/account?done=booked");
  refresh();
  return state;
}

export async function rescheduleAction(previous: FormState, formData: FormData) {
  const actor = await requireRole("customer");
  const state = await runForm({
    previous,
    formData,
    schema: rescheduleSchema,
    success: "Moved.",
    run: async (input) => {
      await rescheduleBooking(getDb(), actor, input, getBusiness().timeZone);
    },
  });
  if (state.success) after(deliverPending);
  if (state.success) redirect("/account?done=moved");
  refresh();
  return state;
}

export async function cancelBookingAction(previous: FormState, formData: FormData) {
  const actor = await requireRole("customer", "staff", "admin");
  const state = await runForm({
    previous,
    formData,
    schema: cancelSchema,
    success: "Booking cancelled.",
    run: ({ bookingId }) => cancelBooking(getDb(), actor, bookingId),
  });
  if (state.success) after(deliverPending);
  // Replaces any earlier "booked" or "moved" message on the customer's page.
  if (state.success && actor.role === "customer") redirect("/account?done=cancelled");
  refresh();
  return state;
}

export async function setOutcomeAction(formData: FormData) {
  const actor = await requireRole("staff", "admin");
  const { bookingId, outcome } = outcomeSchema.parse(Object.fromEntries(formData));
  await setOutcome(getDb(), actor, bookingId, outcome);
  refresh();
}
