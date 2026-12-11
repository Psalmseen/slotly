import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { GoogleOption } from "@/features/auth/components/google-option";
import { SignUpForm } from "@/features/auth/components/sign-up-form";
import { DemoNotice } from "@/features/demo/demo-logins";
import { linkClass, titleClass } from "@/components/ui";

export const metadata: Metadata = { title: "Create an account" };

export default function SignUpPage() {
  return (
    <>
      <h1 className={titleClass}>Create an account</h1>
      <Suspense>
        <DemoNotice />
      </Suspense>
      <SignUpForm />
      <Suspense>
        <GoogleOption />
      </Suspense>
      <p className="text-sm">
        Already have an account?{" "}
        <Link href="/sign-in" className={linkClass}>
          Sign in
        </Link>
      </p>
    </>
  );
}
