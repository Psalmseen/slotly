import Link from "next/link";

import { cardClass } from "@/components/ui";
import { minutesToTime } from "@/lib/time";
import { calendarHref, formatDate } from "../href";
import { spanOnDate, type View } from "../layout";
import type { CalendarBooking } from "../service";

type Props = {
  view: View;
  date: string;
  dates: string[];
  timeZone: string;
  bookings: CalendarBooking[];
  timeOff: { id: string; startsAt: Date; endsAt: Date }[];
};

const STATUS = { completed: "Completed", no_show: "No-show" } as Record<string, string>;

/** The small-screen calendar: the same days as a list. */
export function Agenda({ view, date, dates, timeZone, bookings, timeOff }: Props) {
  return (
    <div className="flex flex-col gap-4">
      {dates.map((day) => {
        const items = bookings.flatMap((booking) => {
          const span = spanOnDate(booking.startsAt, booking.endsAt, day, timeZone);
          return span ? [{ ...booking, ...span }] : [];
        });
        const away = timeOff.some((off) => spanOnDate(off.startsAt, off.endsAt, day, timeZone));

        return (
          <section key={day} className="flex flex-col gap-2">
            <h3 className="font-medium">
              {formatDate(day, { weekday: "long", day: "numeric", month: "short" })}
            </h3>
            {away && (
              <p className="text-sm text-amber-700 dark:text-amber-400">Time off on this day</p>
            )}
            {items.length === 0 && <p className="text-muted text-sm">No appointments.</p>}
            <ul className="flex flex-col gap-2">
              {items.map((booking) => (
                <li key={booking.id}>
                  <Link
                    href={calendarHref(view, date, booking.id)}
                    scroll={false}
                    className={`${cardClass} border-l-accent block border-l-4 px-4 py-3`}
                  >
                    <span className="font-medium">
                      {minutesToTime(booking.startMinute)}–{minutesToTime(booking.endMinute)}
                    </span>{" "}
                    {booking.customerName}
                    <span className="text-muted block text-sm">
                      {booking.serviceName}
                      {STATUS[booking.status] && ` · ${STATUS[booking.status]}`}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
