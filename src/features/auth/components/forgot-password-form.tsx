"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import type { z } from "zod";

import { Field } from "@/components/field";
import { buttonClass } from "@/components/ui";
import { authClient } from "../client";
import { forgotPasswordSchema } from "../schema";

export function ForgotPasswordForm() {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting, isSubmitSuccessful },
  } = useForm<z.infer<typeof forgotPasswordSchema>>({
    resolver: zodResolver(forgotPasswordSchema),
  });

  const onSubmit = handleSubmit(async ({ email }) => {
    const { error } = await authClient.requestPasswordReset({
      email,
      redirectTo: "/reset-password",
    });
    if (error) setError("root", { message: "Could not send the email. Try again." });
  });

  if (isSubmitSuccessful && !errors.root) {
    return <p role="status">If that address has an account, a reset link is on its way.</p>;
  }

  return (
    <form method="post" onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <Field
        label="Email"
        type="email"
        autoComplete="email"
        error={errors.email?.message}
        {...register("email")}
      />
      {errors.root && (
        <p role="alert" className="text-sm text-red-700 dark:text-red-400">
          {errors.root.message}
        </p>
      )}
      <button type="submit" disabled={isSubmitting} className={buttonClass}>
        Send reset link
      </button>
    </form>
  );
}
