import type { Metadata } from "next";
import Link from "next/link";

import { ForgotPasswordForm } from "@/features/auth/components/forgot-password-form";
import { linkClass, titleClass } from "@/components/ui";

export const metadata: Metadata = { title: "Reset your password" };

export default function ForgotPasswordPage() {
  return (
    <>
      <h1 className={titleClass}>Reset your password</h1>
      <ForgotPasswordForm />
      <p className="text-sm">
        <Link href="/sign-in" className={linkClass}>
          Back to sign in
        </Link>
      </p>
    </>
  );
}
