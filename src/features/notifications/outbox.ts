// Call these inside the transaction that changes the booking, so both happen or neither does.
import { and, eq, isNull } from "drizzle-orm";

import type { Db } from "../../db/client";
import { notification } from "../../db/schema";

type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];
type Booking = { id: string; startsAt: Date };

export const REMINDER_LEAD_MS = 24 * 60 * 60 * 1000;

/** A reminder a day ahead. Bookings made later than that get none. */
async function queueReminder(tx: Tx, booking: Booking, now: Date) {
  const sendAt = new Date(booking.startsAt.getTime() - REMINDER_LEAD_MS);
  if (sendAt > now) {
    await tx.insert(notification).values({ bookingId: booking.id, kind: "reminder", sendAt });
  }
}

/** Drops everything not yet sent: it describes a booking that has just changed. */
async function skipPending(tx: Tx, bookingId: string, now: Date) {
  await tx
    .update(notification)
    .set({ skippedAt: now })
    .where(
      and(
        eq(notification.bookingId, bookingId),
        isNull(notification.sentAt),
        isNull(notification.failedAt),
        isNull(notification.skippedAt),
      ),
    );
}

export async function queueBooked(tx: Tx, booking: Booking, now: Date) {
  await tx
    .insert(notification)
    .values({ bookingId: booking.id, kind: "confirmation", sendAt: now });
  await queueReminder(tx, booking, now);
}

export async function queueRescheduled(tx: Tx, booking: Booking, now: Date) {
  await skipPending(tx, booking.id, now);
  await tx.insert(notification).values({ bookingId: booking.id, kind: "rescheduled", sendAt: now });
  await queueReminder(tx, booking, now);
}

export async function queueCancelled(tx: Tx, bookingId: string, now: Date) {
  await skipPending(tx, bookingId, now);
  await tx.insert(notification).values({ bookingId, kind: "cancelled", sendAt: now });
}
