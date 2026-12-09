import Link from "next/link";

import { WEEKDAYS } from "@/lib/time";
import { calendarHref, formatDate } from "../href";
import { monthGrid, shiftDate, type View } from "../layout";

export function MiniCalendar(props: { view: View; date: string; today: string; shown: string[] }) {
  const { view, date, today, shown } = props;

  return (
    <nav aria-label="Choose a date" className="flex flex-col gap-2 text-sm">
      <div className="flex items-center justify-between">
        <Link
          href={calendarHref(view, shiftDate(date, { months: -1 }))}
          aria-label="Previous month"
        >
          ‹
        </Link>
        <p className="font-medium">{formatDate(date, { month: "long", year: "numeric" })}</p>
        <Link href={calendarHref(view, shiftDate(date, { months: 1 }))} aria-label="Next month">
          ›
        </Link>
      </div>
      <div className="grid grid-cols-7 gap-y-1 text-center">
        {WEEKDAYS.map((day) => (
          <span key={day} aria-hidden className="text-xs opacity-60">
            {day.slice(0, 2)}
          </span>
        ))}
        {monthGrid(date).map((cell) => (
          <Link
            key={cell.date}
            href={calendarHref(view, cell.date)}
            aria-label={formatDate(cell.date, { day: "numeric", month: "long", year: "numeric" })}
            aria-current={shown.includes(cell.date) ? "date" : undefined}
            className={[
              "aria-[current]:bg-foreground aria-[current]:text-background rounded py-1",
              cell.inMonth ? "" : "opacity-40",
              cell.date === today ? "font-bold underline" : "",
            ].join(" ")}
          >
            {cell.day}
          </Link>
        ))}
      </div>
    </nav>
  );
}
