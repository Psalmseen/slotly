import { and, asc, eq, inArray, isNull, lte, sql } from "drizzle-orm";

import type { Db } from "../../db/client";
import { booking, notification, service, staff, user } from "../../db/schema";
import { bareAddress, buildIcs } from "./ics";
import type { Mailer } from "./mailer";
import { bookingMessage, renderMessage } from "./templates";

export const MAX_ATTEMPTS = 5;
/** Wait after the first, second, third and fourth failure, in minutes. */
const BACKOFF_MINUTES = [1, 5, 30, 120];
/** How long a claimed message is hidden, in case the process dies while sending it. */
const LEASE_MINUTES = 5;

const later = (now: Date, minutes: number) => new Date(now.getTime() + minutes * 60_000);

type Settings = { appUrl: string; from: string };

/**
 * Takes ownership of due messages. `skip locked` lets several workers run at once without
 * sending anything twice.
 */
function claim(db: Db, now: Date, limit: number) {
  const due = db
    .select({ id: notification.id })
    .from(notification)
    .where(
      and(
        lte(notification.sendAt, now),
        isNull(notification.sentAt),
        isNull(notification.skippedAt),
        isNull(notification.failedAt),
      ),
    )
    .orderBy(asc(notification.sendAt))
    .limit(limit)
    .for("update", { skipLocked: true });

  return db
    .update(notification)
    .set({ sendAt: later(now, LEASE_MINUTES), attempts: sql`${notification.attempts} + 1` })
    .where(inArray(notification.id, due))
    .returning();
}

async function loadBooking(db: Db, bookingId: string) {
  const [found] = await db
    .select({
      booking,
      serviceName: service.name,
      staffName: user.name,
    })
    .from(booking)
    .innerJoin(service, eq(service.id, booking.serviceId))
    .innerJoin(staff, eq(staff.id, booking.staffId))
    .innerJoin(user, eq(user.id, staff.userId))
    .where(eq(booking.id, bookingId));
  const [customer] = await db
    .select({ name: user.name, email: user.email })
    .from(user)
    .where(eq(user.id, found.booking.customerId));
  return { ...found, customer };
}

/** Sends what is due now. Safe to call as often as you like. */
export async function deliverDue(
  db: Db,
  mailer: Mailer,
  settings: Settings,
  now = new Date(),
  limit = 20,
) {
  const result = { sent: 0, skipped: 0, failed: 0 };

  for (const item of await claim(db, now, limit)) {
    const update = (values: Partial<typeof notification.$inferInsert>) =>
      db.update(notification).set(values).where(eq(notification.id, item.id));

    try {
      const {
        booking: found,
        serviceName,
        staffName,
        customer,
      } = await loadBooking(db, item.bookingId);
      // The booking may have changed since this was queued.
      const outdated =
        (item.kind !== "cancelled" && found.status === "cancelled") ||
        (item.kind === "reminder" && found.startsAt <= now);
      if (outdated) {
        await update({ skippedAt: now });
        result.skipped++;
        continue;
      }

      const message = await renderMessage(
        bookingMessage(item.kind, {
          customerName: customer.name,
          serviceName,
          staffName,
          startsAt: found.startsAt,
          timeZone: found.customerTimeZone,
          appUrl: settings.appUrl,
        }),
      );
      const calendar =
        item.kind === "reminder"
          ? undefined
          : buildIcs({
              bookingId: found.id,
              title: `${serviceName} with ${staffName}`,
              description: "Booked with Slotly",
              startsAt: found.startsAt,
              endsAt: found.endsAt,
              updatedAt: found.updatedAt,
              organizerEmail: bareAddress(settings.from),
              cancelled: item.kind === "cancelled",
            });

      await mailer.send({ ...message, to: customer.email, calendar, idempotencyKey: item.id });
      await update({ sentAt: now, lastError: null });
      result.sent++;
    } catch (error) {
      console.error(`Notification ${item.id} failed`, error);
      const lastError = String(error instanceof Error ? error.message : error).slice(0, 500);
      await update(
        item.attempts >= MAX_ATTEMPTS
          ? { failedAt: now, lastError }
          : { sendAt: later(now, BACKOFF_MINUTES[item.attempts - 1]), lastError },
      );
      result.failed++;
    }
  }

  return result;
}
