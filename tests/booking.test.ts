import { randomUUID } from "node:crypto";
import { and, eq, inArray, like, ne } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { createDb } from "@/db/client";
import { auditLog, booking, service, user } from "@/db/schema";
import { addRule, addTimeOff } from "@/features/availability/service";
import {
  cancelBooking,
  createBooking,
  listOpenSlots,
  MAX_UPCOMING,
  rescheduleBooking,
  setOutcome,
  SLOT_TAKEN,
  type Actor,
} from "@/features/booking/service";
import { findStaffBooking, loadCalendar } from "@/features/calendar/service";
import { addStaffByEmail, removeStaff, setStaffServices } from "@/features/staff/service";
import { parseEnv } from "@/lib/env";

// Runs against a real, migrated Postgres.
const db = createDb(parseEnv(process.env).DATABASE_URL);
const run = randomUUID();
const zone = "Europe/London";
// A fixed clock. 2 March 2026 is a Monday on which London is on UTC.
const now = new Date("2026-03-01T12:00:00Z");
const at = (time: string) => new Date(`2026-03-02T${time}:00Z`);
const admin: Actor = { id: "an-admin", role: "admin" };

let serviceId: string;
const staffIds: string[] = [];

async function newCustomer(): Promise<Actor> {
  const id = randomUUID();
  await db
    .insert(user)
    .values({ id, name: "Test", email: `${id}@${run}.test`, emailVerified: true });
  return { id, role: "customer" };
}

/** A staff member who offers the test service on Mondays, 09:00 to 17:00. */
async function newStaff() {
  const account = await newCustomer();
  const member = await addStaffByEmail(db, `${account.id}@${run}.test`);
  staffIds.push(member.id);
  await setStaffServices(db, member.id, [serviceId]);
  await addRule(db, admin, { staffId: member.id, weekday: 1, start: 540, end: 1020 });
  return { staffId: member.id, actor: { id: account.id, role: "staff" } satisfies Actor };
}

const book = (actor: Actor, staffId: string, time: string) =>
  createBooking(db, actor, { serviceId, staffId, startsAt: at(time), timeZone: zone }, zone, now);

const activeBookings = (staffId: string) =>
  db
    .select()
    .from(booking)
    .where(and(eq(booking.staffId, staffId), ne(booking.status, "cancelled")));

beforeAll(async () => {
  const [created] = await db
    .insert(service)
    .values({ name: `Test ${run}`, durationMinutes: 30, bufferMinutes: 10, priceCents: 2000 })
    .returning();
  serviceId = created.id;
});

afterAll(async () => {
  const mine = await db.select().from(booking).where(inArray(booking.staffId, staffIds));
  await db.delete(auditLog).where(
    inArray(
      auditLog.bookingId,
      mine.map((row) => row.id),
    ),
  );
  await db.delete(booking).where(inArray(booking.staffId, staffIds));
  await db.delete(user).where(like(user.email, `%@${run}.test`));
  await db.delete(service).where(eq(service.id, serviceId));
  await db.$client.end();
});

describe("double booking", () => {
  it("lets exactly one of many simultaneous requests win", async () => {
    const { staffId } = await newStaff();
    const customers = await Promise.all(Array.from({ length: 8 }, newCustomer));

    const results = await Promise.allSettled(
      customers.map((customer) => book(customer, staffId, "10:00")),
    );

    expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(1);
    for (const result of results) {
      if (result.status === "rejected") expect(result.reason.message).toBe(SLOT_TAKEN);
    }
    expect(await activeBookings(staffId)).toHaveLength(1);
  });

  it("also holds for requests that only partly overlap", async () => {
    const { staffId } = await newStaff();
    const times = ["11:00", "11:15", "11:30"];
    const customers = await Promise.all(times.map(newCustomer));

    await Promise.allSettled(customers.map((customer, i) => book(customer, staffId, times[i])));

    const rows = await activeBookings(staffId);
    rows.sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
    expect(rows.length).toBeGreaterThan(0);
    for (let i = 1; i < rows.length; i++) {
      expect(rows[i].startsAt >= rows[i - 1].blockedUntil).toBe(true);
    }
  });

  it("is enforced by the database itself", async () => {
    const { staffId } = await newStaff();
    const first = await book(await newCustomer(), staffId, "10:00");

    // Skips every application check.
    const { staffId: sameStaff, customerId, serviceId: sameService } = first;
    const { startsAt, endsAt, blockedUntil, priceCents, customerTimeZone } = first;
    await expect(
      db.insert(booking).values({
        staffId: sameStaff,
        customerId,
        serviceId: sameService,
        startsAt,
        endsAt,
        blockedUntil,
        priceCents,
        customerTimeZone,
      }),
    ).rejects.toMatchObject({
      cause: { constraint: "booking_no_overlap" },
    });
  });

  it("allows the same time with another person", async () => {
    const one = await newStaff();
    const two = await newStaff();
    await book(await newCustomer(), one.staffId, "10:00");
    await expect(book(await newCustomer(), two.staffId, "10:00")).resolves.toBeDefined();
  });
});

describe("booking", () => {
  it("records the price, the buffer and an audit entry", async () => {
    const { staffId } = await newStaff();
    const created = await book(await newCustomer(), staffId, "09:00");

    expect(created).toMatchObject({ priceCents: 2000, status: "confirmed" });
    expect(created.endsAt).toEqual(at("09:30"));
    expect(created.blockedUntil).toEqual(at("09:40"));
    const audit = await db.select().from(auditLog).where(eq(auditLog.bookingId, created.id));
    expect(audit.map((entry) => entry.action)).toEqual(["booking.created"]);
  });

  it.each(["08:00", "09:05", "16:45"])("refuses %s, which is not a slot", async (time) => {
    const { staffId } = await newStaff();
    await expect(book(await newCustomer(), staffId, time)).rejects.toThrow(/not available/);
  });

  it("is for customers only", async () => {
    const { staffId, actor } = await newStaff();
    await expect(book(actor, staffId, "10:00")).rejects.toThrow(/Only customers/);
  });
});

describe("booking limit", () => {
  const times = ["09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00"];

  it("holds when one customer sends several requests at once", async () => {
    const { staffId } = await newStaff();
    const customer = await newCustomer();
    for (const time of times.slice(0, MAX_UPCOMING - 1)) await book(customer, staffId, time);

    const results = await Promise.allSettled(
      times.slice(MAX_UPCOMING - 1).map((time) => book(customer, staffId, time)),
    );

    expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(1);
    expect(await activeBookings(staffId)).toHaveLength(MAX_UPCOMING);
  });

  it("frees a place when a booking is cancelled", async () => {
    const { staffId } = await newStaff();
    const customer = await newCustomer();
    const first = await book(customer, staffId, times[0]);
    for (const time of times.slice(1, MAX_UPCOMING)) await book(customer, staffId, time);
    await expect(book(customer, staffId, times[MAX_UPCOMING])).rejects.toThrow(/upcoming/);

    await cancelBooking(db, customer, first.id, now);

    await expect(book(customer, staffId, times[MAX_UPCOMING])).resolves.toBeDefined();
  });
});

describe("rescheduling and cancelling", () => {
  const move = (actor: Actor, bookingId: string, time: string) =>
    rescheduleBooking(db, actor, { bookingId, startsAt: at(time) }, zone, now);

  it("can move into time that overlaps the booking's own old slot", async () => {
    const { staffId } = await newStaff();
    const customer = await newCustomer();
    const created = await book(customer, staffId, "10:00");

    const moved = await move(customer, created.id, "10:15");

    expect(moved.startsAt).toEqual(at("10:15"));
  });

  it("cannot move onto someone else's booking, and stays put", async () => {
    const { staffId } = await newStaff();
    const customer = await newCustomer();
    const mine = await book(customer, staffId, "10:00");
    await book(await newCustomer(), staffId, "12:00");

    await expect(move(customer, mine.id, "12:00")).rejects.toThrow(SLOT_TAKEN);
    expect((await activeBookings(staffId)).find((row) => row.id === mine.id)?.startsAt).toEqual(
      at("10:00"),
    );
  });

  it("frees the time when cancelled", async () => {
    const { staffId } = await newStaff();
    const customer = await newCustomer();
    const created = await book(customer, staffId, "10:00");
    const open = () =>
      listOpenSlots(
        db,
        { staffId, durationMinutes: 30, bufferMinutes: 10, from: "2026-03-02", days: 1 },
        zone,
        now,
      );
    expect(await open()).not.toContainEqual(at("10:00"));

    await cancelBooking(db, customer, created.id, now);

    expect(await open()).toContainEqual(at("10:00"));
    await expect(book(await newCustomer(), staffId, "10:00")).resolves.toBeDefined();
    await expect(cancelBooking(db, customer, created.id, now)).rejects.toThrow(/no longer/);
  });

  it("hides other people's bookings", async () => {
    const { staffId } = await newStaff();
    const other = await newStaff();
    const created = await book(await newCustomer(), staffId, "10:00");
    const stranger = await newCustomer();

    await expect(cancelBooking(db, stranger, created.id, now)).rejects.toThrow(/not found/);
    await expect(cancelBooking(db, other.actor, created.id, now)).rejects.toThrow(/not found/);
    await expect(move(stranger, created.id, "11:00")).rejects.toThrow(/not found/);
  });

  it("cannot change an appointment that has started", async () => {
    const { staffId } = await newStaff();
    const customer = await newCustomer();
    const created = await book(customer, staffId, "10:00");

    await expect(cancelBooking(db, customer, created.id, at("10:05"))).rejects.toThrow(/started/);
  });
});

describe("running the day", () => {
  const after = at("10:45");
  const statusOf = async (id: string) =>
    (await db.query.booking.findFirst({ where: eq(booking.id, id) }))?.status;

  it("lets the staff member record and undo an outcome once it has started", async () => {
    const { staffId, actor } = await newStaff();
    const created = await book(await newCustomer(), staffId, "10:00");

    await expect(setOutcome(db, actor, created.id, "completed", at("09:59"))).rejects.toThrow(
      /not started/,
    );
    await setOutcome(db, actor, created.id, "no_show", after);
    expect(await statusOf(created.id)).toBe("no_show");
    await setOutcome(db, actor, created.id, "confirmed", after);
    expect(await statusOf(created.id)).toBe("confirmed");

    const audit = await db.select().from(auditLog).where(eq(auditLog.bookingId, created.id));
    expect(audit.filter((entry) => entry.action === "booking.outcome")).toHaveLength(2);
  });

  it("keeps outcomes away from customers and other staff", async () => {
    const { staffId } = await newStaff();
    const other = await newStaff();
    const customer = await newCustomer();
    const created = await book(customer, staffId, "10:00");

    for (const actor of [customer, other.actor]) {
      await expect(setOutcome(db, actor, created.id, "completed", after)).rejects.toThrow(
        /not found/,
      );
    }
    expect(await statusOf(created.id)).toBe("confirmed");
  });

  it("cannot revive a cancelled booking", async () => {
    const { staffId, actor } = await newStaff();
    const created = await book(await newCustomer(), staffId, "10:00");
    await cancelBooking(db, actor, created.id, now);

    await expect(setOutcome(db, actor, created.id, "confirmed", after)).rejects.toThrow(
      /cancelled/,
    );
  });

  it("shows a staff member only their own live bookings", async () => {
    const mine = await newStaff();
    const theirs = await newStaff();
    const kept = await book(await newCustomer(), mine.staffId, "10:00");
    const dropped = await book(await newCustomer(), mine.staffId, "12:00");
    const foreign = await book(await newCustomer(), theirs.staffId, "10:00");
    await cancelBooking(db, mine.actor, dropped.id, now);

    const calendar = await loadCalendar(db, mine.staffId, at("00:00"), at("23:59"));

    expect(calendar.bookings.map((row) => row.id)).toEqual([kept.id]);
    expect(await findStaffBooking(db, mine.actor.id, foreign.id)).toBeUndefined();
  });
});

describe("schedule changes around bookings", () => {
  // These checks use the real clock, so the booking is made far enough ahead of it.
  const future = new Date("2099-03-02T10:00:00Z"); // a Monday

  async function bookedFarAhead() {
    const member = await newStaff();
    await createBooking(
      db,
      await newCustomer(),
      { serviceId, staffId: member.staffId, startsAt: future, timeZone: zone },
      zone,
      new Date("2099-03-01T00:00:00Z"),
    );
    return member;
  }

  it("refuses time off over a booking", async () => {
    const { staffId } = await bookedFarAhead();
    const off = { staffId, startsAt: "2099-03-02T09:00", endsAt: "2099-03-02T12:00", reason: "" };
    await expect(addTimeOff(db, admin, off, zone)).rejects.toThrow(/bookings in that period/);
  });

  it("refuses to remove staff who have upcoming bookings", async () => {
    const { staffId } = await bookedFarAhead();
    await expect(removeStaff(db, staffId)).rejects.toThrow(/upcoming bookings/);
  });
});
