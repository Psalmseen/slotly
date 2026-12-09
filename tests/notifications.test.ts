import { randomUUID } from "node:crypto";
import { asc, eq, inArray, like } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import { createDb } from "@/db/client";
import { auditLog, booking, notification, service, user } from "@/db/schema";
import { addRule } from "@/features/availability/service";
import {
  cancelBooking,
  createBooking,
  rescheduleBooking,
  type Actor,
} from "@/features/booking/service";
import { deliverDue, MAX_ATTEMPTS } from "@/features/notifications/deliver";
import type { Email, Mailer } from "@/features/notifications/mailer";
import { addStaffByEmail, setStaffServices } from "@/features/staff/service";
import { parseEnv } from "@/lib/env";

const db = createDb(parseEnv(process.env).DATABASE_URL);
const run = randomUUID();
const zone = "Europe/London";
const settings = { appUrl: "https://slotly.example", from: "Slotly <hello@slotly.example>" };

// The clock is set in 2001, so delivery here only ever picks up this file's messages.
const now = new Date("2001-03-01T12:00:00Z"); // a Thursday
const at = (time: string) => new Date(`2001-03-05T${time}:00Z`); // the Monday after
const hours = (from: Date, count: number) => new Date(from.getTime() + count * 3_600_000);

let serviceId: string;
let staffId: string;
const bookingIds: string[] = [];

async function newCustomer(): Promise<Actor> {
  const id = randomUUID();
  await db
    .insert(user)
    .values({ id, name: "Casey", email: `${id}@${run}.test`, emailVerified: true });
  return { id, role: "customer" };
}

let minute = 9 * 60;
/** Books the next free hour for a new customer. */
async function book() {
  const customer = await newCustomer();
  const time = `${String(minute / 60).padStart(2, "0")}:00`;
  minute += 60;
  const created = await createBooking(
    db,
    customer,
    { serviceId, staffId, startsAt: at(time), timeZone: "Africa/Lagos" },
    zone,
    now,
  );
  bookingIds.push(created.id);
  return { customer, created, email: `${customer.id}@${run}.test` };
}

const rows = (bookingId: string) =>
  db
    .select()
    .from(notification)
    .where(eq(notification.bookingId, bookingId))
    .orderBy(asc(notification.createdAt), asc(notification.sendAt));

function inbox() {
  const sent: Email[] = [];
  const mailer: Mailer = {
    send: async (email) => {
      sent.push(email);
    },
  };
  const to = (address: string) => sent.filter((email) => email.to === address);
  return { mailer, to };
}

const deliver = (mailer: Mailer, when: Date) => deliverDue(db, mailer, settings, when, 100);

beforeAll(async () => {
  const [created] = await db
    .insert(service)
    .values({ name: `Notify ${run}`, durationMinutes: 30, priceCents: 1000 })
    .returning();
  serviceId = created.id;
  const account = await newCustomer();
  const member = await addStaffByEmail(db, `${account.id}@${run}.test`);
  staffId = member.id;
  await setStaffServices(db, staffId, [serviceId]);
  await addRule(db, { id: "admin", role: "admin" }, { staffId, weekday: 1, start: 540, end: 1020 });
});

afterAll(async () => {
  await db.delete(auditLog).where(inArray(auditLog.bookingId, bookingIds));
  await db.delete(booking).where(inArray(booking.id, bookingIds));
  await db.delete(user).where(like(user.email, `%@${run}.test`));
  await db.delete(service).where(eq(service.id, serviceId));
  await db.$client.end();
});

describe("booking emails", () => {
  it("sends a confirmation now and a reminder a day before", async () => {
    const { created, email } = await book();
    const box = inbox();

    await deliver(box.mailer, now);
    expect(box.to(email)).toHaveLength(1);
    expect(box.to(email)[0].subject).toMatch(/^Booked: /);
    // Shown in the customer's own zone, one hour ahead of London.
    expect(box.to(email)[0].subject).toContain(`${created.startsAt.getUTCHours() + 1}:00`);
    expect(box.to(email)[0].calendar).toContain("METHOD:PUBLISH");

    await deliver(box.mailer, hours(created.startsAt, -25));
    expect(box.to(email)).toHaveLength(1);

    await deliver(box.mailer, hours(created.startsAt, -23));
    await deliver(box.mailer, hours(created.startsAt, -22));
    expect(box.to(email).map((sent) => sent.subject.split(":")[0])).toEqual(["Booked", "Reminder"]);
  });

  it("after a reschedule, says so and reminds for the new time only", async () => {
    const { customer, created, email } = await book();
    const box = inbox();
    await deliver(box.mailer, now);

    const moved = at("16:00");
    await rescheduleBooking(db, customer, { bookingId: created.id, startsAt: moved }, zone, now);
    await deliver(box.mailer, now);
    await deliver(box.mailer, hours(moved, -23));

    expect(box.to(email).map((sent) => sent.subject.split(":")[0])).toEqual([
      "Booked",
      "Moved",
      "Reminder",
    ]);
    expect(box.to(email)[1].subject).toContain("17:00");
    const reminders = (await rows(created.id)).filter((row) => row.kind === "reminder");
    expect(reminders.filter((row) => row.skippedAt)).toHaveLength(1);
    expect(reminders.filter((row) => row.sentAt)).toHaveLength(1);
  });

  it("after a cancellation, sends only the cancellation", async () => {
    const { customer, created, email } = await book();
    const box = inbox();
    // Cancelled before anything was delivered.
    await cancelBooking(db, customer, created.id, now);

    await deliver(box.mailer, now);
    await deliver(box.mailer, hours(created.startsAt, -23));

    expect(box.to(email).map((sent) => sent.subject.split(":")[0])).toEqual(["Cancelled"]);
    expect(box.to(email)[0].calendar).toContain("METHOD:CANCEL");
  });
});

describe("delivery", () => {
  it("retries with a growing delay, then gives up", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { created } = await book();
    const broken: Mailer = { send: async () => Promise.reject(new Error("provider down")) };
    const confirmation = async () =>
      (await rows(created.id)).find((row) => row.kind === "confirmation")!;

    let when = now;
    const waits: number[] = [];
    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
      await deliver(broken, when);
      const row = await confirmation();
      expect(row.attempts).toBe(attempt);
      if (attempt < MAX_ATTEMPTS) {
        waits.push((row.sendAt.getTime() - when.getTime()) / 60_000);
        when = row.sendAt;
      }
    }

    expect(waits).toEqual([1, 5, 30, 120]);
    expect(await confirmation()).toMatchObject({ lastError: "provider down", sentAt: null });
    expect((await confirmation()).failedAt).not.toBeNull();
    vi.restoreAllMocks();
  });

  it("sends each message once even when workers run together", async () => {
    const booked = [await book(), await book()];
    const box = inbox();

    await Promise.all(Array.from({ length: 5 }, () => deliver(box.mailer, now)));

    for (const { email } of booked) expect(box.to(email)).toHaveLength(1);
  });
});
