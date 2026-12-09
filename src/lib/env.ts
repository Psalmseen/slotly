import { z } from "zod";

import { isTimeZone } from "./time";

// An empty line such as `GOOGLE_CLIENT_ID=` means "not set".
const optional = z.preprocess((value) => value || undefined, z.string().optional());

const envSchema = z
  .object({
    DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
    BETTER_AUTH_SECRET: z.string().min(32, "Use at least 32 characters"),
    BETTER_AUTH_URL: z.url({ protocol: /^https?$/ }),
    GOOGLE_CLIENT_ID: optional,
    GOOGLE_CLIENT_SECRET: optional,
    EMAIL_FROM: z.string().default("Slotly <bookings@slotly.test>"),
    // Set one of these two to send email.
    RESEND_API_KEY: optional,
    SMTP_URL: optional,
    // Protects the endpoint that sends reminders.
    CRON_SECRET: z.preprocess(
      (value) => value || undefined,
      z.string().min(16, "Use at least 16 characters").optional(),
    ),
    // Defaults to on in production. Only the end-to-end tests turn it off.
    RATE_LIMIT: z.preprocess((value) => value || undefined, z.enum(["on", "off"]).optional()),
    // A public demo: one-click sign-in and a reset that erases all data.
    DEMO_MODE: z.preprocess((value) => value || undefined, z.enum(["true", "false"]).optional()),
    SEED_PASSWORD: optional,
    BUSINESS_TIMEZONE: z.string().default("Europe/London").refine(isTimeZone, "Unknown time zone"),
    BUSINESS_CURRENCY: z
      .string()
      .regex(/^[A-Z]{3}$/, "Use a three-letter currency code")
      .default("USD"),
  })
  .refine((env) => !env.GOOGLE_CLIENT_ID === !env.GOOGLE_CLIENT_SECRET, {
    message: "Set both Google variables, or neither",
    path: ["GOOGLE_CLIENT_SECRET"],
  })
  .refine((env) => env.DEMO_MODE !== "true" || (env.SEED_PASSWORD?.length ?? 0) >= 8, {
    message: "Demo mode needs a SEED_PASSWORD of at least 8 characters",
    path: ["SEED_PASSWORD"],
  });

export type Env = z.infer<typeof envSchema>;

export function parseEnv(source: Record<string, string | undefined>): Env {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    throw new Error(`Invalid environment variables:\n${z.prettifyError(result.error)}`);
  }
  return result.data;
}
