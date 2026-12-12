import Link from "next/link";

import { cardClass } from "@/components/ui";
import { minutesToTime } from "@/lib/time";
import { calendarHref, formatDate } from "../href";
import { spanOnDate, visibleHours, weekdayOf, type Span, type View } from "../layout";
import type { CalendarBooking } from "../service";

const HOUR_REM = 3.5;

type Props = {
  view: View;
  date: string;
  dates: string[];
  today: string;
  timeZone: string;
  bookings: CalendarBooking[];
  rules: { weekday: number; startMinute: number; endMinute: number }[];
  timeOff: { id: string; startsAt: Date; endsAt: Date; reason: string }[];
};

export function TimeGrid({ view, date, dates, today, timeZone, ...data }: Props) {
  const days = dates.map((day) => ({
    day,
    open: data.rules.filter((rule) => rule.weekday === weekdayOf(day)),
    off: data.timeOff.flatMap((entry) => {
      const span = spanOnDate(entry.startsAt, entry.endsAt, day, timeZone);
      return span ? [{ ...span, id: entry.id, reason: entry.reason }] : [];
    }),
    bookings: data.bookings.flatMap((booking) => {
      const span = spanOnDate(booking.startsAt, booking.endsAt, day, timeZone);
      return span ? [{ ...booking, ...span }] : [];
    }),
  }));

  // Time off is left out: a week away would otherwise stretch the grid to the whole day.
  const hours = visibleHours(days.flatMap((day) => [...day.open, ...day.bookings]));
  const first = hours.from * 60;
  const last = hours.to * 60;
  const rem = (minutes: number) => `${(minutes / 60) * HOUR_REM}rem`;
  const place = (span: Span) => {
    const start = Math.max(span.startMinute, first);
    const end = Math.max(start, Math.min(span.endMinute, last));
    return { top: rem(start - first), height: rem(end - start) };
  };

  return (
    <div className={`${cardClass} overflow-x-auto p-3`}>
      <div className={`flex ${view === "week" ? "min-w-[44rem]" : ""}`}>
        <div aria-hidden className="w-12 shrink-0 pt-8">
          {Array.from({ length: hours.to - hours.from }, (_, i) => (
            <div key={i} className="text-muted text-xs" style={{ height: `${HOUR_REM}rem` }}>
              {minutesToTime(first + i * 60)}
            </div>
          ))}
        </div>
        {days.map((day) => {
          const label = formatDate(day.day, { weekday: "short", day: "numeric" });
          return (
            <section key={day.day} className="border-line min-w-0 flex-1 border-l">
              <h3 className="h-8 text-center text-sm">
                <Link
                  href={calendarHref("day", day.day)}
                  className={
                    day.day === today
                      ? "bg-accent text-accent-foreground rounded-full px-3 py-0.5 font-bold"
                      : "font-medium"
                  }
                >
                  {label}
                </Link>
              </h3>
              {/* Shaded means outside working hours. */}
              <div className="bg-foreground/5 relative" style={{ height: rem(last - first) }}>
                {day.open.map((rule) => (
                  <div
                    key={rule.startMinute}
                    className="bg-surface absolute inset-x-0"
                    style={place(rule)}
                  />
                ))}
                {Array.from({ length: hours.to - hours.from }, (_, i) => (
                  <div
                    key={i}
                    className="border-line absolute inset-x-0 border-t"
                    style={{ top: rem(i * 60) }}
                  />
                ))}
                {day.off.map((entry) => (
                  <div
                    key={entry.id}
                    className="absolute inset-x-0 overflow-hidden bg-amber-500/20 px-1 text-xs"
                    style={place(entry)}
                  >
                    Time off{entry.reason && `: ${entry.reason}`}
                  </div>
                ))}
                <ul>
                  {day.bookings.map((booking) => (
                    <li
                      key={booking.id}
                      className="absolute inset-x-0.5 min-h-6"
                      style={place(booking)}
                    >
                      <Link
                        href={calendarHref(view, date, booking.id)}
                        scroll={false}
                        className={[
                          "block h-full overflow-hidden rounded-md border-l-4 px-1.5 text-xs leading-5 shadow-sm",
                          // A short block has room for one line only.
                          booking.endMinute - booking.startMinute < 45 ? "truncate" : "",
                          booking.status === "completed"
                            ? "border-green-600 bg-green-600/20"
                            : booking.status === "no_show"
                              ? "border-red-600 bg-red-600/20"
                              : "border-accent bg-accent-soft",
                        ].join(" ")}
                      >
                        <span className="font-medium">{minutesToTime(booking.startMinute)}</span>{" "}
                        {booking.customerName} · {booking.serviceName}
                        {booking.status === "no_show" && <span className="sr-only">, no-show</span>}
                        {booking.status === "completed" && (
                          <span className="sr-only">, completed</span>
                        )}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
