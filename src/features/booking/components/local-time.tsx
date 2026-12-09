"use client";

import { useSyncExternalStore } from "react";

import { formatDateTime } from "@/lib/time";

const never = () => () => {};

/** The viewer's time zone. The server, which cannot know it, uses `fallback`. */
export function useViewerTimeZone(fallback: string) {
  return useSyncExternalStore(
    never,
    () => Intl.DateTimeFormat().resolvedOptions().timeZone,
    () => fallback,
  );
}

export function LocalTime({ iso, fallback }: { iso: string; fallback: string }) {
  const timeZone = useViewerTimeZone(fallback);
  return (
    <time dateTime={iso}>
      {formatDateTime(new Date(iso), timeZone)} ({timeZone})
    </time>
  );
}
