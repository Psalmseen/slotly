// After a change run `npm run db:generate`, then `npm run db:migrate`.
import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

import { ROLES } from "../features/auth/roles";

const createdAt = () => timestamp({ withTimezone: true }).notNull().defaultNow();
const updatedAt = () =>
  timestamp({ withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());

export const userRole = pgEnum("user_role", ROLES);

// The four tables below are the ones Better Auth expects.
export const user = pgTable("user", {
  id: text().primaryKey(),
  name: text().notNull(),
  email: text().notNull().unique(),
  emailVerified: boolean().notNull().default(false),
  image: text(),
  role: userRole().notNull().default("customer"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const session = pgTable(
  "session",
  {
    id: text().primaryKey(),
    userId: text()
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    token: text().notNull().unique(),
    expiresAt: timestamp({ withTimezone: true }).notNull(),
    ipAddress: text(),
    userAgent: text(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [index().on(table.userId)],
);

export const account = pgTable(
  "account",
  {
    id: text().primaryKey(),
    userId: text()
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accountId: text().notNull(),
    providerId: text().notNull(),
    accessToken: text(),
    refreshToken: text(),
    idToken: text(),
    accessTokenExpiresAt: timestamp({ withTimezone: true }),
    refreshTokenExpiresAt: timestamp({ withTimezone: true }),
    scope: text(),
    password: text(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [index().on(table.userId), uniqueIndex().on(table.providerId, table.accountId)],
);

export const verification = pgTable(
  "verification",
  {
    id: text().primaryKey(),
    identifier: text().notNull(),
    value: text().notNull(),
    expiresAt: timestamp({ withTimezone: true }).notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [index().on(table.identifier)],
);

export const service = pgTable(
  "service",
  {
    id: uuid().primaryKey().defaultRandom(),
    name: text().notNull(),
    description: text().notNull().default(""),
    durationMinutes: integer().notNull(),
    // Time kept free after each appointment.
    bufferMinutes: integer().notNull().default(0),
    priceCents: integer().notNull(),
    active: boolean().notNull().default(true),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    check("service_duration_positive", sql`${table.durationMinutes} > 0`),
    check("service_buffer_not_negative", sql`${table.bufferMinutes} >= 0`),
    check("service_price_not_negative", sql`${table.priceCents} >= 0`),
  ],
);

export const staff = pgTable("staff", {
  id: uuid().primaryKey().defaultRandom(),
  userId: text()
    .notNull()
    .unique()
    .references(() => user.id, { onDelete: "cascade" }),
  // Staff are switched off rather than deleted, so past bookings keep their reference.
  active: boolean().notNull().default(true),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const staffService = pgTable(
  "staff_service",
  {
    staffId: uuid()
      .notNull()
      .references(() => staff.id, { onDelete: "cascade" }),
    serviceId: uuid()
      .notNull()
      .references(() => service.id, { onDelete: "cascade" }),
  },
  (table) => [primaryKey({ columns: [table.staffId, table.serviceId] })],
);

// Weekly working hours, in the business's local time. Overlaps are blocked by an
// exclusion constraint added in a hand-written migration.
export const availabilityRule = pgTable(
  "availability_rule",
  {
    id: uuid().primaryKey().defaultRandom(),
    staffId: uuid()
      .notNull()
      .references(() => staff.id, { onDelete: "cascade" }),
    // ISO weekday: 1 is Monday, 7 is Sunday.
    weekday: smallint().notNull(),
    // Minutes after midnight.
    startMinute: smallint().notNull(),
    endMinute: smallint().notNull(),
  },
  (table) => [
    check("availability_weekday_range", sql`${table.weekday} between 1 and 7`),
    check(
      "availability_minutes_range",
      sql`${table.startMinute} >= 0 and ${table.endMinute} <= 1440 and ${table.startMinute} < ${table.endMinute}`,
    ),
  ],
);

export const timeOff = pgTable(
  "time_off",
  {
    id: uuid().primaryKey().defaultRandom(),
    staffId: uuid()
      .notNull()
      .references(() => staff.id, { onDelete: "cascade" }),
    startsAt: timestamp({ withTimezone: true }).notNull(),
    endsAt: timestamp({ withTimezone: true }).notNull(),
    reason: text().notNull().default(""),
    createdAt: createdAt(),
  },
  (table) => [
    index().on(table.staffId, table.startsAt),
    check("time_off_ends_after_start", sql`${table.startsAt} < ${table.endsAt}`),
  ],
);

// "cancelled" is the only status that frees the time again.
export const bookingStatus = pgEnum("booking_status", [
  "confirmed",
  "cancelled",
  "completed",
  "no_show",
]);

// Overlaps for one staff member are blocked by an exclusion constraint added in a
// hand-written migration.
export const booking = pgTable(
  "booking",
  {
    id: uuid().primaryKey().defaultRandom(),
    customerId: text()
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    staffId: uuid()
      .notNull()
      .references(() => staff.id, { onDelete: "restrict" }),
    serviceId: uuid()
      .notNull()
      .references(() => service.id, { onDelete: "restrict" }),
    startsAt: timestamp({ withTimezone: true }).notNull(),
    endsAt: timestamp({ withTimezone: true }).notNull(),
    // `endsAt` plus the service's buffer.
    blockedUntil: timestamp({ withTimezone: true }).notNull(),
    // Copied at booking time, so later price changes do not rewrite history.
    priceCents: integer().notNull(),
    // Where the customer was when they booked, for the times in their emails.
    customerTimeZone: text().notNull(),
    status: bookingStatus().notNull().default("confirmed"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    index().on(table.customerId, table.startsAt),
    index().on(table.staffId, table.startsAt),
    check(
      "booking_times_ordered",
      sql`${table.startsAt} < ${table.endsAt} and ${table.endsAt} <= ${table.blockedUntil}`,
    ),
  ],
);

export const auditLog = pgTable(
  "audit_log",
  {
    id: uuid().primaryKey().defaultRandom(),
    // No foreign keys: the record must outlive what it describes.
    actorId: text().notNull(),
    action: text().notNull(),
    bookingId: uuid().notNull(),
    details: jsonb().$type<Record<string, string>>().notNull().default({}),
    createdAt: createdAt(),
  },
  (table) => [index().on(table.bookingId, table.createdAt)],
);

export const notificationKind = pgEnum("notification_kind", [
  "confirmation",
  "rescheduled",
  "cancelled",
  "reminder",
]);

// An outbox: rows are written in the same transaction as the booking change, then delivered.
export const notification = pgTable(
  "notification",
  {
    id: uuid().primaryKey().defaultRandom(),
    bookingId: uuid()
      .notNull()
      .references(() => booking.id, { onDelete: "cascade" }),
    kind: notificationKind().notNull(),
    // When it is next due. Claiming and retrying both push this forward.
    sendAt: timestamp({ withTimezone: true }).notNull(),
    attempts: integer().notNull().default(0),
    lastError: text(),
    sentAt: timestamp({ withTimezone: true }),
    // No longer worth sending, for example a reminder for a cancelled booking.
    skippedAt: timestamp({ withTimezone: true }),
    // Given up after too many attempts.
    failedAt: timestamp({ withTimezone: true }),
    createdAt: createdAt(),
  },
  (table) => [
    index("notification_due_index")
      .on(table.sendAt)
      .where(
        sql`${table.sentAt} is null and ${table.skippedAt} is null and ${table.failedAt} is null`,
      ),
    index().on(table.bookingId),
  ],
);

// Better Auth counts requests here, so limits hold across server instances.
export const rateLimit = pgTable("rate_limit", {
  id: text().primaryKey(),
  key: text().notNull().unique(),
  count: integer().notNull(),
  lastRequest: bigint({ mode: "number" }).notNull(),
});
