import type { View } from "./layout";

export function calendarHref(view: View, date: string, booking?: string) {
  const query = new URLSearchParams({ view, date });
  if (booking) query.set("booking", booking);
  return `/staff?${query}` as const;
}

/** Formats a "YYYY-MM-DD" date. UTC on both sides, so no zone can shift the day. */
export function formatDate(date: string, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" }).format(
    new Date(`${date}T00:00:00Z`),
  );
}
