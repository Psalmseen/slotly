import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { ResetPasswordForm } from "@/features/auth/components/reset-password-form";
import { linkClass, titleClass } from "@/components/ui";

export const metadata: Metadata = {
  title: "Choose a new password",
  // The address holds a one-time token; do not pass it on to other sites.
  referrer: "no-referrer",
};

export default function ResetPasswordPage({ searchParams }: PageProps<"/reset-password">) {
  return (
    <>
      <h1 className={titleClass}>Choose a new password</h1>
      <Suspense>
        <Reset searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Reset({ searchParams }: Pick<PageProps<"/reset-password">, "searchParams">) {
  const { token } = await searchParams;
  if (typeof token !== "string") {
    return (
      <p>
        That link has expired or was already used.{" "}
        <Link href="/forgot-password" className={linkClass}>
          Ask for a new one
        </Link>
      </p>
    );
  }
  return <ResetPasswordForm token={token} />;
}
