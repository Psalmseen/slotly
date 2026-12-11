import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { linkClass, titleClass } from "@/components/ui";
import { GoogleOption } from "@/features/auth/components/google-option";
import { SignInForm } from "@/features/auth/components/sign-in-form";
import { DemoLogins } from "@/features/demo/demo-logins";

export const metadata: Metadata = { title: "Sign in" };

export default function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  return (
    <>
      <div>
        <h1 className={titleClass}>Sign in</h1>
        <p className="text-muted mt-1 text-sm">
          New here?{" "}
          <Link href="/sign-up" className={linkClass}>
            Create an account
          </Link>
        </p>
      </div>
      <Suspense>
        <OAuthError searchParams={searchParams} />
      </Suspense>
      <SignInForm />
      <Suspense>
        <GoogleOption />
      </Suspense>
      <p className="text-center text-sm">
        <Link href="/forgot-password" className={linkClass}>
          Forgot your password?
        </Link>
      </p>
      <Suspense>
        <DemoLogins compact />
      </Suspense>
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
