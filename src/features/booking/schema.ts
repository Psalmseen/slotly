import { z } from "zod";

import { isTimeZone } from "../../lib/time";

const instant = z.iso.datetime().transform((value) => new Date(value));
const timeZone = z.string().refine(isTimeZone, "Unknown time zone");

export const createBookingSchema = z.object({
  serviceId: z.uuid(),
  staffId: z.uuid(),
  startsAt: instant,
  timeZone,
});

export const rescheduleSchema = z.object({ bookingId: z.uuid(), startsAt: instant });

export const cancelSchema = z.object({ bookingId: z.uuid() });
