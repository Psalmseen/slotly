"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import type { z } from "zod";

import { Field } from "@/components/field";
import { buttonClass } from "@/components/ui";
import { authClient } from "../client";
import { safeNext } from "../next-path";
import { signInSchema } from "../schema";

export function SignInForm() {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting, isSubmitSuccessful },
  } = useForm<z.infer<typeof signInSchema>>({ resolver: zodResolver(signInSchema) });

  const onSubmit = handleSubmit(async (values) => {
    const { error } = await authClient.signIn.email(values);
    if (error) {
      setError("root", { message: error.message ?? "Could not sign you in. Try again." });
      return;
    }
    // A full page load, so nothing cached for a previous user survives.
    window.location.assign(safeNext(window.location.search));
  });

  const busy = isSubmitting || (isSubmitSuccessful && !errors.root);

  return (
    // `method="post"` keeps the password out of the URL if the form is submitted before hydration.
    <form method="post" onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <Field
        label="Email"
        type="email"
        autoComplete="email"
        error={errors.email?.message}
        {...register("email")}
      />
      <Field
        label="Password"
        type="password"
        autoComplete="current-password"
        error={errors.password?.message}
        {...register("password")}
      />
      {errors.root && (
        <p role="alert" className="text-sm text-red-700 dark:text-red-400">
          {errors.root.message}
        </p>
      )}
      <button type="submit" disabled={busy} className={buttonClass}>
        {busy ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
