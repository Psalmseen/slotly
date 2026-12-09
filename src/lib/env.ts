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
    BUSINESS_TIMEZONE: z.string().default("Europe/London").refine(isTimeZone, "Unknown time zone"),
    BUSINESS_CURRENCY: z
      .string()
      .regex(/^[A-Z]{3}$/, "Use a three-letter currency code")
      .default("USD"),
  })
  .refine((env) => !env.GOOGLE_CLIENT_ID === !env.GOOGLE_CLIENT_SECRET, {
    message: "Set both Google variables, or neither",
    path: ["GOOGLE_CLIENT_SECRET"],
  });

export type Env = z.infer<typeof envSchema>;

export function parseEnv(source: Record<string, string | undefined>): Env {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    throw new Error(`Invalid environment variables:\n${z.prettifyError(result.error)}`);
  }
  return result.data;
}
