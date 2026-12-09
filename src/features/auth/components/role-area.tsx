import Link from "next/link";
import { Suspense, type ReactNode } from "react";

import type { Role } from "../roles";
import { requireRole } from "../session";
import { SignOutButton } from "./sign-out-button";

type Props = { role: Role; title: string; children: ReactNode };

const NAVIGATION: Partial<
  Record<Role, { href: "/admin/bookings" | "/admin/services" | "/admin/staff"; label: string }[]>
> = {
  admin: [
    { href: "/admin/bookings", label: "Bookings" },
    { href: "/admin/services", label: "Services" },
    { href: "/admin/staff", label: "Staff" },
  ],
};

// Reading the session is request-time work, so it streams in behind Suspense.
export function RoleArea(props: Props) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-6 py-10">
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
