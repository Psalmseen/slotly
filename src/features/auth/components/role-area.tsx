import Link from "next/link";
import { Suspense, type ReactNode } from "react";

import type { Role } from "../roles";
import { requireRole } from "../session";
import { SignOutButton } from "./sign-out-button";
import { VerifyEmailNotice } from "./verify-email-notice";

type Props = { role: Role; title: string; wide?: boolean; children: ReactNode };

type Section = {
  href: "/admin/bookings" | "/admin/services" | "/admin/staff" | "/staff" | "/staff/schedule";
  label: string;
};

const NAVIGATION: Partial<Record<Role, Section[]>> = {
  admin: [
    { href: "/admin/bookings", label: "Bookings" },
    { href: "/admin/services", label: "Services" },
    { href: "/admin/staff", label: "Staff" },
  ],
  staff: [
    { href: "/staff", label: "Calendar" },
    { href: "/staff/schedule", label: "My schedule" },
  ],
};

// Reading the session is request-time work, so it streams in behind Suspense.
export function RoleArea(props: Props) {
  return (
    <main
      id="main"
      className={`mx-auto flex w-full flex-col gap-6 px-6 py-10 ${props.wide ? "max-w-6xl" : "max-w-3xl"}`}
    >
      <Suspense fallback={<p className="opacity-70">Loading…</p>}>
        <Gate {...props} />
      </Suspense>
    </main>
  );
}

async function Gate({ role, title, children }: Props) {
  const user = await requireRole(role);

  return (
    <>
      <header className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">{title}</h1>
          <p className="text-sm opacity-70">
            Signed in as {user.name} ({user.role})
          </p>
        </div>
        <SignOutButton />
      </header>
      {!user.emailVerified && <VerifyEmailNotice email={user.email} />}
      {NAVIGATION[role] && (
        <nav aria-label="Sections" className="border-foreground/10 flex gap-4 border-b pb-2">
          {NAVIGATION[role].map(({ href, label }) => (
            <Link key={href} href={href} className="underline">
              {label}
            </Link>
          ))}
        </nav>
      )}
      {children}
    </>
  );
}
