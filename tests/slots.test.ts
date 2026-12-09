import { describe, expect, it } from "vitest";

import { findSlots, type SlotQuery } from "@/features/booking/slots";

// Monday 2 March 2026, 09:00 to 11:00, in a zone that is on UTC at that date.
const query: SlotQuery = {
  from: "2026-03-02",
  days: 1,
  timeZone: "Europe/London",
  rules: [{ weekday: 1, startMinute: 540, endMinute: 660 }],
  timeOff: [],
  busy: [],
  durationMinutes: 30,
  bufferMinutes: 0,
  now: new Date("2026-03-01T12:00:00Z"),
};

const times = (change: Partial<SlotQuery> = {}) =>
  findSlots({ ...query, ...change }).map((slot) => slot.toISOString().slice(11, 16));

const at = (time: string) => new Date(`2026-03-02T${time}:00Z`);

describe("findSlots", () => {
  it("offers every quarter hour that finishes before closing", () => {
    expect(times()).toEqual(["09:00", "09:15", "09:30", "09:45", "10:00", "10:15", "10:30"]);
  });

  it("offers nothing on a day without hours", () => {
    expect(times({ from: "2026-03-03" })).toEqual([]);
  });

  it("keeps clear of time off", () => {
    expect(times({ timeOff: [{ start: at("09:30"), end: at("10:15") }] })).toEqual([
      "09:00",
      "10:15",
      "10:30",
    ]);
  });

  it("keeps the buffer clear before an existing booking", () => {
    const busy = [{ start: at("10:00"), end: at("10:30") }];
    expect(times({ busy })).toEqual(["09:00", "09:15", "09:30", "10:30"]);
    expect(times({ busy, bufferMinutes: 15 })).toEqual(["09:00", "09:15", "10:30"]);
  });

  it("gives an hour's notice", () => {
    expect(times({ now: at("08:45") })).toEqual(["09:45", "10:00", "10:15", "10:30"]);
  });

  it("stops 60 days ahead", () => {
    expect(times({ now: new Date("2025-12-01T00:00:00Z") })).toEqual([]);
  });

  it("follows local time when the offset changes", () => {
    // 09:00 in London is 09:00 UTC before 29 March 2026 and 08:00 UTC after it.
    const weekly = { rules: [{ weekday: 1, startMinute: 540, endMinute: 570 }], days: 8 };
    expect(
      findSlots({ ...query, ...weekly, from: "2026-03-23" }).map((slot) => slot.toISOString()),
    ).toEqual(["2026-03-23T09:00:00.000Z", "2026-03-30T08:00:00.000Z"]);
  });

  it("skips the hour that does not exist when the clocks go forward", () => {
    const night = [{ weekday: 7, startMinute: 0, endMinute: 180 }];
    // Local 01:00 to 02:00 is skipped on this Sunday, leaving two real hours.
    expect(
      times({ from: "2026-03-29", rules: night, now: new Date("2026-03-27T00:00:00Z") }),
    ).toEqual(["00:00", "00:15", "00:30", "00:45", "01:00", "01:15", "01:30"]);
  });

  it("never offers the same instant twice when the clocks go back", () => {
    const night = [{ weekday: 7, startMinute: 0, endMinute: 180 }];
    const slots = times({
      from: "2026-10-25",
      rules: night,
      now: new Date("2026-10-23T00:00:00Z"),
    });
    expect(new Set(slots).size).toBe(slots.length);
  });
});
