import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { GoogleOption } from "@/features/auth/components/google-option";
import { SignInForm } from "@/features/auth/components/sign-in-form";
import { DemoLogins } from "@/features/demo/demo-logins";

export const metadata: Metadata = { title: "Sign in" };

export default function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  return (
    <>
      <h1 className="text-2xl font-semibold">Sign in</h1>
      <Suspense>
        <OAuthError searchParams={searchParams} />
      </Suspense>
      <Suspense>
        <DemoLogins />
      </Suspense>
      <SignInForm />
      <Suspense>
        <GoogleOption />
      </Suspense>
      <p className="text-sm">
        <Link href="/forgot-password" className="underline">
          Forgot your password?
        </Link>
      </p>
      <p className="text-sm">
        New here?{" "}
        <Link href="/sign-up" className="underline">
          Create an account
        </Link>
      </p>
    </>
  );
}

// Google sends failures back as `?error=...`.
async function OAuthError({ searchParams }: Pick<PageProps<"/sign-in">, "searchParams">) {
  const { error } = await searchParams;
  if (!error) return null;

  return (
    <p role="alert" className="text-sm text-red-700 dark:text-red-400">
      {error === "account_not_linked"
        ? "That email already has an account. Sign in with your password."
        : "Google sign-in did not work. Try again."}
    </p>
  );
}
