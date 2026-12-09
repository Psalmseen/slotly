// Pure date and position maths for the calendar. Dates are "YYYY-MM-DD" in the business's zone.
import { Temporal } from "temporal-polyfill";

const DAY_MINUTES = 24 * 60;

export type View = "day" | "week";

export type Span = { startMinute: number; endMinute: number };

const plain = (date: string) => Temporal.PlainDate.from(date);

export function shiftDate(date: string, by: { days?: number; months?: number }) {
  return plain(date).add(by).toString();
}

/** The dates on screen: one day, or Monday to Sunday around it. */
export function visibleDates(view: View, date: string) {
  if (view === "day") return [date];
  const monday = plain(date).subtract({ days: plain(date).dayOfWeek - 1 });
  return Array.from({ length: 7 }, (_, i) => monday.add({ days: i }).toString());
}

/** Six Monday-first weeks covering the month of `date`. */
export function monthGrid(date: string) {
  const first = plain(date).with({ day: 1 });
  const start = first.subtract({ days: first.dayOfWeek - 1 });
  return Array.from({ length: 42 }, (_, i) => {
    const day = start.add({ days: i });
    return { date: day.toString(), day: day.day, inMonth: day.month === first.month };
  });
}

export function weekdayOf(date: string) {
  return plain(date).dayOfWeek;
}

/**
 * The part of a time range that falls on a date, as minutes after local midnight, or null.
 * Wall-clock minutes, so blocks line up with the hour labels even on days the clocks change.
 */
export function spanOnDate(start: Date, end: Date, date: string, timeZone: string): Span | null {
  const wall = (instant: Date) =>
    Temporal.Instant.fromEpochMilliseconds(instant.getTime())
      .toZonedDateTimeISO(timeZone)
      .toPlainDateTime();
  const from = wall(start);
  const to = wall(end);
  const minuteOf = (time: Temporal.PlainDateTime) => {
    const order = Temporal.PlainDate.compare(time.toPlainDate(), plain(date));
    if (order !== 0) return order < 0 ? 0 : DAY_MINUTES;
    return time.hour * 60 + time.minute;
  };

  const startMinute = minuteOf(from);
  const endMinute = minuteOf(to);
  return startMinute < endMinute ? { startMinute, endMinute } : null;
}

/** Whole hours that fit everything shown, and never less than 09:00 to 17:00. */
export function visibleHours(spans: Span[]) {
  const first = Math.min(9 * 60, ...spans.map((span) => span.startMinute));
  const last = Math.max(17 * 60, ...spans.map((span) => span.endMinute));
  return { from: Math.floor(first / 60), to: Math.ceil(last / 60) };
}
