// Pure slot generation: no database, no clock. Everything it needs is passed in.
import { Temporal } from "temporal-polyfill";

export const SLOT_STEP_MINUTES = 15;
export const MIN_NOTICE_MINUTES = 60;
export const BOOKING_WINDOW_DAYS = 60;

const MINUTE = 60_000;

export type Interval = { start: Date; end: Date };

export type SlotQuery = {
  /** First local date to look at, as "YYYY-MM-DD" in the business's time zone. */
  from: string;
  days: number;
  timeZone: string;
  /** Weekly hours: ISO weekday and minutes after local midnight. */
  rules: { weekday: number; startMinute: number; endMinute: number }[];
  timeOff: Interval[];
  /** Existing bookings, each ending when its buffer ends. */
  busy: Interval[];
  durationMinutes: number;
  bufferMinutes: number;
  now: Date;
};

const overlaps = (start: number, end: number, other: Interval) =>
  start < other.end.getTime() && other.start.getTime() < end;

/** The instant of a wall-clock minute on a date, or null if the clocks skip over it. */
function instantAt(date: Temporal.PlainDate, minute: number, timeZone: string) {
  const wall = date.toPlainDateTime().add({ minutes: minute });
  const zoned = wall.toZonedDateTime(timeZone);
  return zoned.toPlainDateTime().equals(wall) ? zoned.epochMilliseconds : null;
}

export function findSlots(query: SlotQuery): Date[] {
  const earliest = query.now.getTime() + MIN_NOTICE_MINUTES * MINUTE;
  const latest = query.now.getTime() + BOOKING_WINDOW_DAYS * 24 * 60 * MINUTE;
  const slots: number[] = [];

  for (let offset = 0; offset < query.days; offset++) {
    const date = Temporal.PlainDate.from(query.from).add({ days: offset });

    for (const rule of query.rules) {
      if (rule.weekday !== date.dayOfWeek) continue;
      // The closing time as an instant, so a clock change inside the shift is handled.
      const closes = date
        .toPlainDateTime()
        .add({ minutes: rule.endMinute })
        .toZonedDateTime(query.timeZone).epochMilliseconds;

      for (let minute = rule.startMinute; minute < rule.endMinute; minute += SLOT_STEP_MINUTES) {
        const start = instantAt(date, minute, query.timeZone);
        if (start === null || start < earliest || start > latest) continue;

        const end = start + query.durationMinutes * MINUTE;
        if (end > closes) continue;
        if (query.timeOff.some((off) => overlaps(start, end, off))) continue;

        const blockedUntil = end + query.bufferMinutes * MINUTE;
        if (query.busy.some((taken) => overlaps(start, blockedUntil, taken))) continue;

        slots.push(start);
      }
    }
  }

  return slots.sort((a, b) => a - b).map((time) => new Date(time));
}

/** The business's local date at an instant, as "YYYY-MM-DD". */
export function localDate(instant: Date, timeZone: string) {
  return Temporal.Instant.fromEpochMilliseconds(instant.getTime())
    .toZonedDateTimeISO(timeZone)
    .toPlainDate()
    .toString();
}

export function addDays(date: string, days: number) {
  return Temporal.PlainDate.from(date).add({ days }).toString();
}
