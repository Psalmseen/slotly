import Link from "next/link";

import { calendarHref, formatDate } from "../href";
import { shiftDate, type View } from "../layout";

const button =
  "rounded-md border border-foreground/20 px-3 py-1 text-sm aria-[current]:bg-foreground aria-[current]:text-background";

export function Toolbar(props: { view: View; date: string; dates: string[]; today: string }) {
  const { view, date, dates, today } = props;
  const step = view === "week" ? 7 : 1;
  const title =
    view === "day"
      ? formatDate(date, { weekday: "long", day: "numeric", month: "long", year: "numeric" })
      : `${formatDate(dates[0], { day: "numeric", month: "short" })} – ${formatDate(dates[6], {
          day: "numeric",
          month: "short",
          year: "numeric",
        })}`;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="text-lg font-semibold">{title}</h2>
      <div className="flex flex-wrap gap-2">
        <Link href={calendarHref(view, shiftDate(date, { days: -step }))} className={button}>
          Previous<span className="sr-only"> {view}</span>
        </Link>
        <Link href={calendarHref(view, today)} className={button}>
          Today
        </Link>
        <Link href={calendarHref(view, shiftDate(date, { days: step }))} className={button}>
          Next<span className="sr-only"> {view}</span>
        </Link>
        {(["day", "week"] as const).map((option) => (
          <Link
            key={option}
            href={calendarHref(option, date)}
            aria-current={option === view ? "true" : undefined}
            className={`${button} capitalize`}
          >
            {option}
          </Link>
        ))}
      </div>
    </div>
  );
}
