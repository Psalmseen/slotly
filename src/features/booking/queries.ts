import "server-only";

import { connection } from "next/server";
import { z } from "zod";

import { getDb } from "@/db";
import { requireRole } from "@/features/auth/session";
import { getBusiness } from "@/lib/business";
import { DomainError } from "@/lib/errors";
import { findBookingForChange, listBookings, listOffers, listOpenSlots } from "./service";
import { addDays, BOOKING_WINDOW_DAYS, localDate } from "./slots";

export const LAST_WEEK = Math.floor(BOOKING_WINDOW_DAYS / 7);

export function readWeek(value: unknown) {
  const week = Number(value);
  return Number.isInteger(week) && week >= 0 && week <= LAST_WEEK ? week : 0;
}

/** Public: anyone may browse what can be booked. */
export async function getOffers() {
  await connection();
  return listOffers(getDb());
}

/** Public: free start times for one week, as ISO strings. */
export async function getWeekSlots(query: {
  staffId: string;
  durationMinutes: number;
  bufferMinutes: number;
  week: number;
  ignoreBookingId?: string;
}) {
  await connection();
  const { timeZone } = getBusiness();
  const from = addDays(localDate(new Date(), timeZone), query.week * 7);
  const slots = await listOpenSlots(getDb(), { ...query, from, days: 7 }, timeZone);
  return slots.map((slot) => slot.toISOString());
}

/** Splits bookings into those still to come and the rest, newest first. */
function split<T extends { status: string; startsAt: Date }>(bookings: T[]) {
  const now = new Date();
  const isUpcoming = (booking: T) => booking.status === "confirmed" && booking.startsAt > now;
  return {
    upcoming: bookings.filter(isUpcoming),
    past: bookings.filter((booking) => !isUpcoming(booking)).reverse(),
  };
}

export async function getMyBookings() {
  const user = await requireRole("customer");
  return split(await listBookings(getDb(), { customerId: user.id }));
}

export async function getStaffBookings() {
  const user = await requireRole("staff");
  return split(await listBookings(getDb(), { staffUserId: user.id }));
}

export async function getAllBookings() {
  await requireRole("admin");
  return split(await listBookings(getDb(), "all"));
}

export async function getMyBooking(id: string) {
  const user = await requireRole("customer");
  if (!z.uuid().safeParse(id).success) return undefined;
  try {
    return await findBookingForChange(getDb(), user, id);
  } catch (error) {
    if (error instanceof DomainError) return undefined;
    throw error;
  }
}
