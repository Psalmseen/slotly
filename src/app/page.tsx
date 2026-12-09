import Link from "next/link";
import { Suspense } from "react";

import { DemoLogins } from "@/features/demo/demo-logins";

export default function Home() {
  return (
    <main
      id="main"
      className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-4 px-6"
    >
      <h1 className="text-4xl font-semibold tracking-tight">Slotly</h1>
      <p className="text-lg opacity-70">Appointment booking for small service businesses.</p>
      <p className="flex flex-wrap gap-4">
        <Link href="/book" className="underline">
          Book an appointment
        </Link>
        {/* A plain link: /dashboard is a route handler that redirects by role. */}
        <a href="/dashboard" className="underline">
          Open my dashboard
        </a>
        <Link href="/sign-up" className="underline">
          Create an account
        </Link>
      </p>
      <Suspense>
        <DemoLogins />
      </Suspense>
    </main>
  );
}
