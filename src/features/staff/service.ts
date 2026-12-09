import { and, asc, eq, gt } from "drizzle-orm";

import type { Db } from "../../db/client";
import {
  availabilityRule,
  booking,
  service,
  staff,
  staffService,
  timeOff,
  user,
} from "../../db/schema";
import { DomainError } from "../../lib/errors";

/** Turns an existing account into a staff member, or brings a former one back. */
export async function addStaffByEmail(db: Db, email: string) {
  return db.transaction(async (tx) => {
    const [account] = await tx.select().from(user).where(eq(user.email, email)).for("update");
    if (!account) {
      throw new DomainError("No account uses that email. Ask them to sign up first.");
    }
    if (account.role === "admin") {
      throw new DomainError("An admin account cannot also be a staff member.");
    }
    // Proves the account belongs to whoever reads that address.
    if (!account.emailVerified) {
      throw new DomainError("They have not confirmed their email yet. Ask them to use the link.");
    }

    const [upcoming] = await tx
      .select({ id: booking.id })
      .from(booking)
      .where(
        and(
          eq(booking.customerId, account.id),
          eq(booking.status, "confirmed"),
          gt(booking.startsAt, new Date()),
        ),
      )
      .limit(1);
    if (upcoming) {
      throw new DomainError("They have upcoming bookings as a customer. Cancel those first.");
    }

    await tx.update(user).set({ role: "staff" }).where(eq(user.id, account.id));
    const [member] = await tx
      .insert(staff)
      .values({ userId: account.id })
      .onConflictDoUpdate({ target: staff.userId, set: { active: true, updatedAt: new Date() } })
      .returning();
    return member;
  });
}

/** Switches a staff member off. Their account becomes a customer account again. */
export async function removeStaff(db: Db, staffId: string) {
  await db.transaction(async (tx) => {
    const [member] = await tx
      .update(staff)
      .set({ active: false })
      .where(eq(staff.id, staffId))
      .returning();
    if (!member) throw new DomainError("That staff member no longer exists.");

    // The update above locks the row, so no new booking can arrive during this check.
    const [upcoming] = await tx
      .select({ id: booking.id })
      .from(booking)
      .where(
        and(
          eq(booking.staffId, staffId),
          eq(booking.status, "confirmed"),
          gt(booking.startsAt, new Date()),
        ),
      )
      .limit(1);
    if (upcoming) {
      throw new DomainError("They have upcoming bookings. Cancel those first.");
    }

    await tx.update(user).set({ role: "customer" }).where(eq(user.id, member.userId));
  });
}

export async function setStaffServices(db: Db, staffId: string, serviceIds: string[]) {
  await db.transaction(async (tx) => {
    await tx.delete(staffService).where(eq(staffService.staffId, staffId));
    if (serviceIds.length > 0) {
      await tx.insert(staffService).values(serviceIds.map((serviceId) => ({ staffId, serviceId })));
    }
  });
}

/** A staff member with their services, weekly hours and time off that has not ended. */
export async function findStaff(db: Db, where: { id: string } | { userId: string }) {
  const [member] = await db
    .select({
      id: staff.id,
      userId: staff.userId,
      active: staff.active,
      name: user.name,
      email: user.email,
    })
    .from(staff)
    .innerJoin(user, eq(user.id, staff.userId))
    .where("id" in where ? eq(staff.id, where.id) : eq(staff.userId, where.userId));
  if (!member) return undefined;

  const [services, rules, leave] = await Promise.all([
    db
      .select({ id: service.id, name: service.name, active: service.active })
      .from(staffService)
      .innerJoin(service, eq(service.id, staffService.serviceId))
      .where(eq(staffService.staffId, member.id))
      .orderBy(asc(service.name)),
    db
      .select()
      .from(availabilityRule)
      .where(eq(availabilityRule.staffId, member.id))
      .orderBy(asc(availabilityRule.weekday), asc(availabilityRule.startMinute)),
    db
      .select()
      .from(timeOff)
      .where(and(eq(timeOff.staffId, member.id), gt(timeOff.endsAt, new Date())))
      .orderBy(asc(timeOff.startsAt)),
  ]);

  return { ...member, services, rules, timeOff: leave };
}

export async function listStaff(db: Db) {
  const ids = await db
    .select({ id: staff.id })
    .from(staff)
    .innerJoin(user, eq(user.id, staff.userId))
    .orderBy(asc(user.name));
  // One lookup per person is fine for a single small business.
  const members = await Promise.all(ids.map(({ id }) => findStaff(db, { id })));
  return members.filter((member) => member !== undefined);
}
