"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useForm } from "react-hook-form";
import type { z } from "zod";

import { Field } from "@/components/field";
import { buttonClass } from "@/components/ui";
import { authClient } from "../client";
import { resetPasswordSchema } from "../schema";

export function ResetPasswordForm({ token }: { token: string }) {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting, isSubmitSuccessful },
  } = useForm<z.infer<typeof resetPasswordSchema>>({ resolver: zodResolver(resetPasswordSchema) });

  const onSubmit = handleSubmit(async ({ password }) => {
    const { error } = await authClient.resetPassword({ newPassword: password, token });
    if (error) {
      setError("root", { message: error.message ?? "Could not change the password." });
    }
  });

  if (isSubmitSuccessful && !errors.root) {
    return (
      <p role="status">
        Password changed.{" "}
        <Link href="/sign-in" className="underline">
          Sign in
        </Link>
      </p>
    );
  }

  return (
    <form method="post" onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <Field
        label="New password"
        type="password"
        autoComplete="new-password"
        error={errors.password?.message}
        {...register("password")}
      />
      {errors.root && (
        <p role="alert" className="text-sm text-red-700 dark:text-red-400">
          {errors.root.message}
        </p>
      )}
      <button type="submit" disabled={isSubmitting} className={buttonClass}>
        Change password
      </button>
    </form>
  );
}
