"use client";

import { useViewerTimeZone } from "./local-time";

type Props = {
  iso: string;
  timeZone: string;
  /** Show the date where the viewer is, not in `timeZone`. */
  viewer?: boolean;
};

/** A calendar-page style date. Decorative: the full date is written beside it. */
export function DateTile({ iso, timeZone, viewer }: Props) {
  const viewerZone = useViewerTimeZone(timeZone);
  const format = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat("en-GB", {
      ...options,
      timeZone: viewer ? viewerZone : timeZone,
    }).format(new Date(iso));

  return (
    <span
      aria-hidden
      className="bg-accent-soft text-accent-text flex size-14 shrink-0 flex-col items-center justify-center rounded-xl leading-none"
    >
      <span className="text-xs font-semibold uppercase">{format({ month: "short" })}</span>
      <span className="mt-1 text-xl font-bold">{format({ day: "numeric" })}</span>
    </span>
  );
}
