import { z } from "zod";

import { timeToMinutes } from "../../lib/time";

const time = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Enter a time")
  .transform(timeToMinutes);

export const ruleSchema = z
  .object({
    staffId: z.uuid(),
    weekday: z.coerce.number().int().min(1).max(7),
    start: time,
    end: time,
  })
  .refine((rule) => rule.start < rule.end, {
    message: "End after the start time",
    path: ["end"],
  });

const localDateTime = z.iso.datetime({ local: true, error: "Enter a date and time" });

export const timeOffSchema = z
  .object({
    staffId: z.uuid(),
    startsAt: localDateTime,
    endsAt: localDateTime,
    reason: z.string().trim().max(200).default(""),
  })
  // Both are wall-clock strings in the same format, so text order is time order.
  .refine((value) => value.startsAt < value.endsAt, {
    message: "End after the start",
    path: ["endsAt"],
  });
