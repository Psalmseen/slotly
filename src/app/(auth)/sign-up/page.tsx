import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { GoogleOption } from "@/features/auth/components/google-option";
import { SignUpForm } from "@/features/auth/components/sign-up-form";

export const metadata: Metadata = { title: "Create an account · Slotly" };

export default function SignUpPage() {
  return (
    <>
      <h1 className="text-2xl font-semibold">Create an account</h1>
      <SignUpForm />
      <Suspense>
        <GoogleOption />
      </Suspense>
      <p className="text-sm">
        Already have an account?{" "}
        <Link href="/sign-in" className="underline">
          Sign in
        </Link>
      </p>
    </>
  );
}
