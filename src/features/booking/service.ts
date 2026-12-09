import { and, asc, eq, gt, ne } from "drizzle-orm";

import type { Db } from "../../db/client";
import {
  auditLog,
  availabilityRule,
  booking,
  service,
  staff,
  staffService,
  timeOff,
  user,
} from "../../db/schema";
import {
  DomainError,
  hasPgCode,
  PG_DEADLOCK_DETECTED,
  PG_EXCLUSION_VIOLATION,
} from "../../lib/errors";
import type { Role } from "../auth/roles";
import { queueBooked, queueCancelled, queueRescheduled } from "../notifications/outbox";
import { findSlots, localDate } from "./slots";

export type Actor = { id: string; role: Role };

type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

const MINUTE = 60_000;
export const SLOT_TAKEN = "That time was just taken. Pick another.";
const UNAVAILABLE = "That time is not available. Pick another.";
/** Stops one account from holding a staff member's whole calendar. */
export const MAX_UPCOMING = 5;

/**
 * Runs a transaction that writes a booking's times. Two overlapping writes arriving together can
 * deadlock inside the constraint check, so that case is retried and then fails as a plain clash.
 */
async function writeTimes<T>(db: Db, work: (tx: Tx) => Promise<T>): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await db.transaction(work);
    } catch (error) {
      if (hasPgCode(error, PG_EXCLUSION_VIOLATION)) throw new DomainError(SLOT_TAKEN);
      if (!hasPgCode(error, PG_DEADLOCK_DETECTED)) throw error;
      if (attempt >= 5) throw new DomainError(SLOT_TAKEN);
    }
  }
}

/** Working hours and time off for one staff member. */
async function loadSchedule(db: Db | Tx, staffId: string, now: Date) {
  const rules = await db
    .select()
    .from(availabilityRule)
    .where(eq(availabilityRule.staffId, staffId));
  const leave = await db
    .select()
    .from(timeOff)
    .where(and(eq(timeOff.staffId, staffId), gt(timeOff.endsAt, now)));
  return { rules, timeOff: leave.map((off) => ({ start: off.startsAt, end: off.endsAt })) };
}

/** Throws unless `startsAt` is a slot the schedule offers. Clashes are left to the database. */
async function assertScheduled(
  tx: Tx,
  slot: { staffId: string; startsAt: Date; durationMinutes: number; bufferMinutes: number },
  timeZone: string,
  now: Date,
) {
  const offered = findSlots({
    ...(await loadSchedule(tx, slot.staffId, now)),
    from: localDate(slot.startsAt, timeZone),
    days: 1,
    timeZone,
    busy: [],
    durationMinutes: slot.durationMinutes,
    bufferMinutes: slot.bufferMinutes,
    now,
  });
  if (!offered.some((time) => time.getTime() === slot.startsAt.getTime())) {
    throw new DomainError(UNAVAILABLE);
  }
}

/**
 * Locks the staff row in shared mode: bookings can run side by side, but adding time off or
 * removing the person has to wait.
 */
async function lockActiveStaff(tx: Tx, staffId: string) {
  const [member] = await tx.select().from(staff).where(eq(staff.id, staffId)).for("share");
  if (!member?.active) throw new DomainError("That person is not taking bookings.");
  return member;
}

/**
 * Counting is only safe if the same customer's other bookings wait their turn, so the customer
 * row is locked first. "no key update" still lets rows that reference the user be inserted.
 */
async function assertUnderLimit(tx: Tx, customerId: string, now: Date) {
  await tx.select({ id: user.id }).from(user).where(eq(user.id, customerId)).for("no key update");
  const upcoming = await tx.$count(
    booking,
    and(
      eq(booking.customerId, customerId),
      eq(booking.status, "confirmed"),
      gt(booking.startsAt, now),
    ),
  );
  if (upcoming >= MAX_UPCOMING) {
    throw new DomainError(
      `You already have ${MAX_UPCOMING} upcoming bookings. Cancel one to book another.`,
    );
  }
}

/** A service, if this staff member currently offers it. */
async function findOffer(db: Db | Tx, serviceId: string, staffId: string) {
  const [offer] = await db
    .select({
      name: service.name,
      durationMinutes: service.durationMinutes,
      bufferMinutes: service.bufferMinutes,
      priceCents: service.priceCents,
    })
    .from(staffService)
    .innerJoin(service, eq(service.id, staffService.serviceId))
    .where(
      and(
        eq(staffService.serviceId, serviceId),
        eq(staffService.staffId, staffId),
        eq(service.active, true),
      ),
    );
  return offer;
}

export async function createBooking(
  db: Db,
  actor: Actor,
  input: { serviceId: string; staffId: string; startsAt: Date; timeZone: string },
  businessTimeZone: string,
  now = new Date(),
) {
  if (actor.role !== "customer") throw new DomainError("Only customers can make bookings.");

  return writeTimes(db, async (tx) => {
    await assertUnderLimit(tx, actor.id, now);
    await lockActiveStaff(tx, input.staffId);
    const offer = await findOffer(tx, input.serviceId, input.staffId);
    if (!offer) throw new DomainError("That service is not offered by this person.");

    await assertScheduled(
      tx,
      { ...offer, staffId: input.staffId, startsAt: input.startsAt },
      businessTimeZone,
      now,
    );

    const endsAt = new Date(input.startsAt.getTime() + offer.durationMinutes * MINUTE);
    const [created] = await tx
      .insert(booking)
      .values({
        customerId: actor.id,
        staffId: input.staffId,
        serviceId: input.serviceId,
        startsAt: input.startsAt,
        endsAt,
        blockedUntil: new Date(endsAt.getTime() + offer.bufferMinutes * MINUTE),
        priceCents: offer.priceCents,
        customerTimeZone: input.timeZone,
      })
      .returning();

    await tx.insert(auditLog).values({
      actorId: actor.id,
      action: "booking.created",
      bookingId: created.id,
      details: { startsAt: created.startsAt.toISOString() },
    });
    await queueBooked(tx, created, now);
    return created;
  });
}

/**
 * Customers act on their own bookings, staff on bookings with them, admins on any.
 * One message for "missing" and "not yours", so ids cannot be probed.
 */
async function findAllowed(db: Db | Tx, actor: Actor, bookingId: string) {
  const [found] = await db
    .select({ booking, staffUserId: staff.userId })
    .from(booking)
    .innerJoin(staff, eq(staff.id, booking.staffId))
    .where(eq(booking.id, bookingId));

  const allowed =
    found &&
    (actor.role === "admin" ||
      (actor.role === "customer" && found.booking.customerId === actor.id) ||
      (actor.role === "staff" && found.staffUserId === actor.id));
  if (!allowed) throw new DomainError("That booking was not found.");
  return found.booking;
}

/** Re-reads a booking with a row lock, and checks it can still be changed. */
async function lockUpcoming(tx: Tx, bookingId: string, now: Date) {
  const [current] = await tx.select().from(booking).where(eq(booking.id, bookingId)).for("update");
  if (!current || current.status !== "confirmed") {
    throw new DomainError("That booking can no longer be changed.");
  }
  if (current.startsAt <= now) throw new DomainError("That appointment has already started.");
  return current;
}

export async function rescheduleBooking(
  db: Db,
  actor: Actor,
  input: { bookingId: string; startsAt: Date },
  businessTimeZone: string,
  now = new Date(),
) {
  if (actor.role === "staff") throw new DomainError("Ask the customer or an admin to move it.");

  return writeTimes(db, async (tx) => {
    const { staffId } = await findAllowed(tx, actor, input.bookingId);
    // Staff first, then booking: every writer locks in this order.
    await lockActiveStaff(tx, staffId);
    const current = await lockUpcoming(tx, input.bookingId, now);

    // Keep the length that was booked, even if the service has changed since.
    const duration = current.endsAt.getTime() - current.startsAt.getTime();
    const buffer = current.blockedUntil.getTime() - current.endsAt.getTime();
    await assertScheduled(
      tx,
      {
        staffId,
        startsAt: input.startsAt,
        durationMinutes: duration / MINUTE,
        bufferMinutes: buffer / MINUTE,
      },
      businessTimeZone,
      now,
    );

    const endsAt = new Date(input.startsAt.getTime() + duration);
    const [updated] = await tx
      .update(booking)
      .set({
        startsAt: input.startsAt,
        endsAt,
        blockedUntil: new Date(endsAt.getTime() + buffer),
      })
      .where(eq(booking.id, current.id))
      .returning();

    await tx.insert(auditLog).values({
      actorId: actor.id,
      action: "booking.rescheduled",
      bookingId: current.id,
      details: { from: current.startsAt.toISOString(), to: updated.startsAt.toISOString() },
    });
    await queueRescheduled(tx, updated, now);
    return updated;
  });
}

export async function cancelBooking(db: Db, actor: Actor, bookingId: string, now = new Date()) {
  await db.transaction(async (tx) => {
    await findAllowed(tx, actor, bookingId);
    const current = await lockUpcoming(tx, bookingId, now);
    await tx.update(booking).set({ status: "cancelled" }).where(eq(booking.id, current.id));
    await tx
      .insert(auditLog)
      .values({ actorId: actor.id, action: "booking.cancelled", bookingId: current.id });
    await queueCancelled(tx, current.id, now);
  });
}

export const OUTCOMES = ["confirmed", "completed", "no_show"] as const;
export type Outcome = (typeof OUTCOMES)[number];

/**
 * Records how an appointment went. "confirmed" undoes a mistake. Only the staff member it was
 * with, or an admin, and only once it has started.
 */
export async function setOutcome(
  db: Db,
  actor: Actor,
  bookingId: string,
  outcome: Outcome,
  now = new Date(),
) {
  if (actor.role === "customer") throw new DomainError("That booking was not found.");

  await db.transaction(async (tx) => {
    await findAllowed(tx, actor, bookingId);
    const [current] = await tx
      .select()
      .from(booking)
      .where(eq(booking.id, bookingId))
      .for("update");
    if (current.status === "cancelled") throw new DomainError("That booking was cancelled.");
    if (current.startsAt > now) throw new DomainError("That appointment has not started yet.");
    if (current.status === outcome) return;

    await tx.update(booking).set({ status: outcome }).where(eq(booking.id, bookingId));
    await tx.insert(auditLog).values({
      actorId: actor.id,
      action: "booking.outcome",
      bookingId,
      details: { from: current.status, to: outcome },
    });
  });
}

// ---------- reads ----------

/** Active services that at least one active staff member offers, with who offers them. */
export async function listOffers(db: Db) {
  const rows = await db
    .select({ service, staffId: staff.id, staffName: user.name })
    .from(staffService)
    .innerJoin(service, eq(service.id, staffService.serviceId))
    .innerJoin(staff, eq(staff.id, staffService.staffId))
    .innerJoin(user, eq(user.id, staff.userId))
    .where(and(eq(service.active, true), eq(staff.active, true)))
    .orderBy(asc(service.name), asc(user.name));

  const offers = new Map<
    string,
    { service: typeof service.$inferSelect; staff: { id: string; name: string }[] }
  >();
  for (const row of rows) {
    const offer = offers.get(row.service.id) ?? { service: row.service, staff: [] };
    offer.staff.push({ id: row.staffId, name: row.staffName });
    offers.set(row.service.id, offer);
  }
  return [...offers.values()];
}

/** Free slots for one staff member over `days` local dates. */
export async function listOpenSlots(
  db: Db,
  query: {
    staffId: string;
    durationMinutes: number;
    bufferMinutes: number;
    from: string;
    days: number;
    /** A booking being moved does not block its own new time. */
    ignoreBookingId?: string;
  },
  timeZone: string,
  now = new Date(),
) {
  const taken = await db
    .select({ start: booking.startsAt, end: booking.blockedUntil })
    .from(booking)
    .where(
      and(
        eq(booking.staffId, query.staffId),
        ne(booking.status, "cancelled"),
        gt(booking.blockedUntil, now),
        query.ignoreBookingId ? ne(booking.id, query.ignoreBookingId) : undefined,
      ),
    );

  return findSlots({
    ...(await loadSchedule(db, query.staffId, now)),
    from: query.from,
    days: query.days,
    timeZone,
    busy: taken,
    durationMinutes: query.durationMinutes,
    bufferMinutes: query.bufferMinutes,
    now,
  });
}

/** Bookings with the names needed to show them. */
export function listBookings(db: Db, filter: { customerId: string } | "all") {
  const customer = db.$with("customer").as(db.select({ id: user.id, name: user.name }).from(user));
  const where = filter === "all" ? undefined : eq(booking.customerId, filter.customerId);

  return db
    .with(customer)
    .select({
      id: booking.id,
      startsAt: booking.startsAt,
      endsAt: booking.endsAt,
      status: booking.status,
      priceCents: booking.priceCents,
      serviceName: service.name,
      staffName: user.name,
      customerName: customer.name,
    })
    .from(booking)
    .innerJoin(service, eq(service.id, booking.serviceId))
    .innerJoin(staff, eq(staff.id, booking.staffId))
    .innerJoin(user, eq(user.id, staff.userId))
    .innerJoin(customer, eq(customer.id, booking.customerId))
    .where(where)
    .orderBy(asc(booking.startsAt));
}

/** One booking this actor may see, with what a reschedule needs. */
export async function findBookingForChange(db: Db, actor: Actor, bookingId: string) {
  const found = await findAllowed(db, actor, bookingId);
  const [names] = await db
    .select({ serviceName: service.name, staffName: user.name })
    .from(staff)
    .innerJoin(user, eq(user.id, staff.userId))
    .innerJoin(service, eq(service.id, found.serviceId))
    .where(eq(staff.id, found.staffId));
  return {
    ...found,
    ...names,
    durationMinutes: (found.endsAt.getTime() - found.startsAt.getTime()) / MINUTE,
    bufferMinutes: (found.blockedUntil.getTime() - found.endsAt.getTime()) / MINUTE,
  };
}
