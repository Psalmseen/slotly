import { and, eq, gt, lt, ne } from "drizzle-orm";

import type { Db } from "../../db/client";
import { availabilityRule, booking, staff, timeOff } from "../../db/schema";
import { DomainError, hasPgCode, PG_EXCLUSION_VIOLATION } from "../../lib/errors";
import { localToDate } from "../../lib/time";
import type { Role } from "../auth/roles";

export type Actor = { id: string; role: Role };

/** Admins manage anyone's schedule. Staff manage only their own. */
async function assertCanManage(db: Db, actor: Actor, staffId: string) {
  const [member] = await db.select().from(staff).where(eq(staff.id, staffId));
  const allowed =
    member && (actor.role === "admin" || (actor.role === "staff" && member.userId === actor.id));
  // One message for "missing" and "not yours", so ids cannot be probed.
  if (!allowed) throw new DomainError("You cannot change that schedule.");
}

export async function addRule(
  db: Db,
  actor: Actor,
  rule: { staffId: string; weekday: number; start: number; end: number },
) {
  await assertCanManage(db, actor, rule.staffId);
  try {
    const [created] = await db
      .insert(availabilityRule)
      .values({
        staffId: rule.staffId,
        weekday: rule.weekday,
        startMinute: rule.start,
        endMinute: rule.end,
      })
      .returning();
    return created;
  } catch (error) {
    if (hasPgCode(error, PG_EXCLUSION_VIOLATION)) {
      throw new DomainError("Those hours overlap hours already set for that day.");
    }
    throw error;
  }
}

export async function removeRule(db: Db, actor: Actor, ruleId: string) {
  const [rule] = await db.select().from(availabilityRule).where(eq(availabilityRule.id, ruleId));
  if (!rule) return;
  await assertCanManage(db, actor, rule.staffId);
  await db.delete(availabilityRule).where(eq(availabilityRule.id, ruleId));
}

export async function addTimeOff(
  db: Db,
  actor: Actor,
  input: { staffId: string; startsAt: string; endsAt: string; reason: string },
  timeZone: string,
) {
  await assertCanManage(db, actor, input.staffId);
  const startsAt = localToDate(input.startsAt, timeZone);
  const endsAt = localToDate(input.endsAt, timeZone);
  // Can happen around a clock change, even when the wall-clock times looked ordered.
  if (startsAt >= endsAt) throw new DomainError("The end must be after the start.");

  return db.transaction(async (tx) => {
    // Bookings take a shared lock on this row, so none can slip in between check and insert.
    await tx.select().from(staff).where(eq(staff.id, input.staffId)).for("update");

    const [clash] = await tx
      .select({ id: booking.id })
      .from(booking)
      .where(
        and(
          eq(booking.staffId, input.staffId),
          ne(booking.status, "cancelled"),
          lt(booking.startsAt, endsAt),
          gt(booking.endsAt, startsAt),
        ),
      )
      .limit(1);
    if (clash) {
      throw new DomainError("There are bookings in that period. Cancel or move them first.");
    }

    const [created] = await tx
      .insert(timeOff)
      .values({ staffId: input.staffId, startsAt, endsAt, reason: input.reason })
      .returning();
    return created;
  });
}

export async function removeTimeOff(db: Db, actor: Actor, timeOffId: string) {
  const [entry] = await db.select().from(timeOff).where(eq(timeOff.id, timeOffId));
  if (!entry) return;
  await assertCanManage(db, actor, entry.staffId);
  await db.delete(timeOff).where(eq(timeOff.id, timeOffId));
}
