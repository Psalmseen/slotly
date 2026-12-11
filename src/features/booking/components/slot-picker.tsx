"use client";

import Link from "next/link";

import { useViewerTimeZone } from "./local-time";
import { cardClass, chipClass } from "@/components/ui";

type Props = {
  slots: string[];
  fallbackZone: string;
  /** The page address with its query string, to which the chosen time is added. */
  href: string;
  selected?: string;
};

/** Times grouped by day, both in the viewer's own time zone. */
export function SlotPicker({ slots, fallbackZone, href, selected }: Props) {
  const timeZone = useViewerTimeZone(fallbackZone);
  const day = new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone,
  });
  const clock = new Intl.DateTimeFormat("en-GB", { timeStyle: "short", timeZone });

  const days = new Map<string, string[]>();
  for (const slot of slots) {
    const key = day.format(new Date(slot));
    days.set(key, [...(days.get(key) ?? []), slot]);
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-muted text-sm">Times are shown in {timeZone}.</p>
      {slots.length === 0 && <p className={`${cardClass} p-5`}>No free times this week.</p>}
      {[...days].map(([label, times]) => (
        <section key={label} className={`${cardClass} flex flex-col gap-3 p-4 sm:p-5`}>
          <h3 className="font-semibold">{label}</h3>
          <ul className="grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-5">
            {times.map((slot) => (
              <li key={slot}>
                <Link
                  href={`${href}&start=${encodeURIComponent(slot)}`}
                  aria-current={slot === selected ? "true" : undefined}
                  className={`${chipClass} block text-center tabular-nums`}
                >
                  {clock.format(new Date(slot))}
                  <span className="sr-only"> on {label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
