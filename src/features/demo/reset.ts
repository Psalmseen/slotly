// Puts the database back to the demo's starting state. It erases everything.
import { eq, sql } from "drizzle-orm";

import type { Db } from "../../db/client";
import { notification, service, staff, user } from "../../db/schema";
import { DEMO_USERS } from "../auth/demo-users";
import { seedDemoUsers } from "../auth/seed";
import type { createAuth } from "../auth/server";
import { createBooking, listOpenSlots, setOutcome } from "../booking/service";
import { addDays, localDate } from "../booking/slots";
import { seedDemoCatalogue } from "../staff/seed";

const DAY = 86_400_000;

export async function resetDemo(
  db: Db,
  auth: ReturnType<typeof createAuth>,
  password: string,
  businessTimeZone: string,
  now = new Date(),
) {
  await db.execute(sql`
    truncate table audit_log, notification, booking, availability_rule, time_off, staff_service,
      staff, service, session, account, verification, rate_limit, "user" cascade
  `);
  await seedDemoUsers(db, auth, password);
  await seedDemoCatalogue(db);
  await seedBookings(db, businessTimeZone, now);
}

/** A visit last week and a few coming up, so no screen starts empty. */
async function seedBookings(db: Db, timeZone: string, now: Date) {
  const emailOf = (role: string) => DEMO_USERS.find((demo) => demo.role === role)!.email;
  const [customer] = await db
    .select()
    .from(user)
    .where(eq(user.email, emailOf("customer")));
  const [member] = await db
    .select({ id: staff.id, userId: staff.userId })
    .from(staff)
    .innerJoin(user, eq(user.id, staff.userId))
    .where(eq(user.email, emailOf("staff")));
  const services = await db.select().from(service).orderBy(service.name);
  const actor = { id: customer.id, role: "customer" as const };

  /** Books a slot as if it were `at`, starting the search `offset` days later. */
  async function book(index: number, offset: number, pick: number, at: Date) {
    const chosen = services[index % services.length];
    const slots = await listOpenSlots(
      db,
      {
        staffId: member.id,
        durationMinutes: chosen.durationMinutes,
        bufferMinutes: chosen.bufferMinutes,
        from: addDays(localDate(at, timeZone), offset),
        days: 7,
      },
      timeZone,
      at,
    );
    const startsAt = slots[Math.min(pick, slots.length - 1)];
    return createBooking(
      db,
      actor,
      { serviceId: chosen.id, staffId: member.id, startsAt, timeZone },
      timeZone,
      at,
    );
  }

  const past = await book(0, 1, 4, new Date(now.getTime() - 10 * DAY));
  await setOutcome(db, { id: member.userId, role: "staff" }, past.id, "completed", now);

  // Starting from today, so the staff calendar has something on it when first opened.
  await book(0, 0, 2, now);
  await book(1, 1, 8, now);
  await book(0, 2, 12, now);
  // Nothing here should be emailed.
  await db.delete(notification);
}
