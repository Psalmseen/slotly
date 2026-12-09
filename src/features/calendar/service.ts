import { and, asc, eq, gt, lt, ne } from "drizzle-orm";

import type { Db } from "../../db/client";
import { availabilityRule, booking, service, staff, timeOff, user } from "../../db/schema";

const bookingColumns = {
  id: booking.id,
  startsAt: booking.startsAt,
  endsAt: booking.endsAt,
  status: booking.status,
  priceCents: booking.priceCents,
  serviceName: service.name,
  customerName: user.name,
  customerEmail: user.email,
};

const selectBookings = (db: Db) =>
  db
    .select(bookingColumns)
    .from(booking)
    .innerJoin(service, eq(service.id, booking.serviceId))
    .innerJoin(user, eq(user.id, booking.customerId));

/** Everything one staff member's calendar shows between two instants. */
export async function loadCalendar(db: Db, staffId: string, from: Date, to: Date) {
  const [bookings, rules, leave] = await Promise.all([
    selectBookings(db)
      .where(
        and(
          eq(booking.staffId, staffId),
          ne(booking.status, "cancelled"),
          lt(booking.startsAt, to),
          gt(booking.endsAt, from),
        ),
      )
      .orderBy(asc(booking.startsAt)),
    db.select().from(availabilityRule).where(eq(availabilityRule.staffId, staffId)),
    db
      .select()
      .from(timeOff)
      .where(and(eq(timeOff.staffId, staffId), lt(timeOff.startsAt, to), gt(timeOff.endsAt, from)))
      .orderBy(asc(timeOff.startsAt)),
  ]);
  return { bookings, rules, timeOff: leave };
}

/** One booking, only if it is with the staff member signed in as `userId`. */
export async function findStaffBooking(db: Db, userId: string, bookingId: string) {
  const [found] = await selectBookings(db)
    .innerJoin(staff, eq(staff.id, booking.staffId))
    .where(and(eq(booking.id, bookingId), eq(staff.userId, userId)));
  return found;
}

export type CalendarBooking = Awaited<ReturnType<typeof loadCalendar>>["bookings"][number];
