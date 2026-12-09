import { z } from "zod";

import { priceToCents } from "../../lib/money";

const minutes = (min: number, max: number) =>
  z.coerce
    .number("Enter a number of minutes")
    .int("Use whole minutes")
    .min(min, `Use at least ${min}`)
    .max(max, `Use at most ${max}`)
    .multipleOf(5, "Use steps of 5 minutes");

export const serviceSchema = z.object({
  name: z.string().trim().min(1, "Enter a name").max(80),
  description: z.string().trim().max(500).default(""),
  durationMinutes: minutes(5, 480),
  bufferMinutes: minutes(0, 120),
  price: z
    .string()
    .trim()
    .regex(/^\d{1,6}(\.\d{1,2})?$/, "Enter a price such as 25 or 25.50")
    .transform(priceToCents),
  // A checkbox is only sent when ticked.
  active: z
    .literal("on")
    .optional()
    .transform((value) => value === "on"),
});

export type ServiceInput = z.output<typeof serviceSchema>;
