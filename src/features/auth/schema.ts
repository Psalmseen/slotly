import { z } from "zod";

export const MIN_PASSWORD_LENGTH = 8;

export const signInSchema = z.object({
  email: z.email("Enter a valid email address"),
  password: z.string().min(1, "Enter your password"),
});

const newPassword = z
  .string()
  .min(MIN_PASSWORD_LENGTH, `Use at least ${MIN_PASSWORD_LENGTH} characters`)
  .max(128);

export const forgotPasswordSchema = signInSchema.pick({ email: true });

export const resetPasswordSchema = z.object({ password: newPassword });

export const signUpSchema = z.object({
  name: z.string().trim().min(1, "Enter your name").max(100),
  email: z.email("Enter a valid email address"),
  password: newPassword,
});
