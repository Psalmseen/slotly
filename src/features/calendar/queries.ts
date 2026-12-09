import "server-only";

import { z } from "zod";

import { getDb } from "@/db";
import { requireRole } from "@/features/auth/session";
import { localDate } from "@/features/booking/slots";
import { findStaff } from "@/features/staff/service";
import { getBusiness } from "@/lib/business";
import { localToDate } from "@/lib/time";
import { shiftDate, visibleDates, type View } from "./layout";
import { findStaffBooking, loadCalendar } from "./service";

/** The signed-in staff member's calendar for the view and date in the address. */
export async function getMyCalendar(query: { view?: unknown; date?: unknown; booking?: unknown }) {
  const user = await requireRole("staff");
  const db = getDb();
  const profile = await findStaff(db, { userId: user.id });
  if (!profile) return undefined;

  const { timeZone } = getBusiness();
  const now = new Date();
  const today = localDate(now, timeZone);
  const view: View = query.view === "week" ? "week" : "day";
  const parsed = z.iso.date().safeParse(query.date);
  const date = parsed.success ? parsed.data : today;
  const dates = visibleDates(view, date);

  const data = await loadCalendar(
    db,
    profile.id,
    localToDate(`${dates[0]}T00:00`, timeZone),
    localToDate(`${shiftDate(dates[dates.length - 1], { days: 1 })}T00:00`, timeZone),
  );

  // Looked up on its own, so the drawer still shows a booking that was just cancelled.
  const id = z.uuid().safeParse(query.booking);
  const selected = id.success ? await findStaffBooking(db, user.id, id.data) : undefined;

  return { ...data, view, date, dates, today, now, selected, timeZone };
}
