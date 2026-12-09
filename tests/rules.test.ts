import { describe, expect, it } from "vitest";

import { safeNext } from "@/features/auth/next-path";
import { ruleSchema, timeOffSchema } from "@/features/availability/schema";
import { serviceSchema } from "@/features/services/schema";
import { bookingBlockers } from "@/features/staff/bookable";
import { centsToPrice, priceToCents } from "@/lib/money";
import { localToDate, minutesToTime, timeToMinutes } from "@/lib/time";

const staffId = "00000000-0000-4000-8000-000000000000";

describe("time", () => {
  it("converts between clock times and minutes", () => {
    expect(timeToMinutes("09:05")).toBe(545);
    expect(minutesToTime(545)).toBe("09:05");
  });

  it.each([
    ["2026-01-15T09:00", "2026-01-15T09:00:00.000Z"], // winter, UTC+0
    ["2026-07-15T09:00", "2026-07-15T08:00:00.000Z"], // summer, UTC+1
    ["2026-03-29T01:30", "2026-03-29T01:30:00.000Z"], // skipped by the clocks: moves to 02:30
    ["2026-10-25T01:30", "2026-10-25T00:30:00.000Z"], // happens twice: the first one
  ])("reads %s in London as %s", (local, utc) => {
    expect(localToDate(local, "Europe/London").toISOString()).toBe(utc);
  });
});

describe("prices", () => {
  it("keeps money exact", () => {
    expect(priceToCents("19.99")).toBe(1999);
    expect(priceToCents("5.5")).toBe(550);
    expect(centsToPrice(550)).toBe("5.50");
  });
});

describe("validation", () => {
  const service = { name: "Cut", durationMinutes: "30", bufferMinutes: "0", price: "20" };

  it("reads a service form", () => {
    expect(serviceSchema.parse(service)).toMatchObject({ price: 2000, active: false });
  });

  it.each([
    { durationMinutes: "0" },
    { durationMinutes: "32" },
    { bufferMinutes: "-5" },
    { price: "-1" },
    { price: "1.999" },
    { name: " " },
  ])("rejects a service with %o", (change) => {
    expect(serviceSchema.safeParse({ ...service, ...change }).success).toBe(false);
  });

  it("rejects hours that end before they start", () => {
    const rule = { staffId, weekday: "1", start: "17:00", end: "09:00" };
    expect(ruleSchema.safeParse(rule).success).toBe(false);
  });

  it("rejects time off that ends before it starts", () => {
    const entry = { staffId, startsAt: "2026-05-02T09:00", endsAt: "2026-05-01T09:00" };
    expect(timeOffSchema.safeParse(entry).success).toBe(false);
  });
});

describe("bookingBlockers", () => {
  const ready = { active: true, services: [{ active: true }], rules: [{}] };

  it("is empty for someone ready to be booked", () => {
    expect(bookingBlockers(ready)).toEqual([]);
  });

  it("lists everything that is missing", () => {
    expect(bookingBlockers({ active: false, services: [{ active: false }], rules: [] })).toEqual([
      "No longer on the staff",
      "No active service",
      "No working hours",
    ]);
  });
});

describe("safeNext", () => {
  it("returns to the booking page the visitor came from", () => {
    const next = "/book/abc?staff=1&start=x";
    expect(safeNext(`?next=${encodeURIComponent(next)}`)).toBe(next);
  });

  it.each([
    "",
    "?next=https://evil.example/book",
    "?next=//evil.example/book",
    "?next=/%5Cevil.example/book",
    "?next=/book/../admin",
    "?next=/bookings",
  ])("goes to the dashboard for %j", (search) => {
    expect(safeNext(search)).toBe("/dashboard");
  });
});
