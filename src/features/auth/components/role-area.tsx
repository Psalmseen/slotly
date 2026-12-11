import { Suspense, type ReactNode } from "react";

import { Avatar } from "@/components/avatar";
import { HeaderBar } from "@/components/header-bar";
import { titleClass } from "@/components/ui";
import type { Role } from "../roles";
import { requireRole } from "../session";
import { SectionNav, type Section } from "./section-nav";
import { SignOutButton } from "./sign-out-button";
import { VerifyEmailNotice } from "./verify-email-notice";

type Props = { role: Role; title: string; wide?: boolean; children: ReactNode };

const NAVIGATION: Record<Role, Section[]> = {
  admin: [
    { href: "/admin", label: "Overview" },
    { href: "/admin/bookings", label: "Bookings" },
    { href: "/admin/services", label: "Services" },
    { href: "/admin/staff", label: "Staff" },
  ],
  staff: [
    { href: "/staff", label: "Calendar" },
    { href: "/staff/schedule", label: "My schedule" },
  ],
  customer: [
    { href: "/account", label: "My bookings" },
    { href: "/book", label: "Book" },
  ],
};

const width = (wide?: boolean) =>
  `mx-auto flex w-full flex-col gap-6 px-4 py-8 sm:px-6 ${wide ? "max-w-6xl" : "max-w-3xl"}`;

// Reading the session is request-time work, so it streams in behind Suspense.
export function RoleArea(props: Props) {
  return (
    <Suspense
      fallback={
        <>
          <HeaderBar />
          <main id="main" className={width(props.wide)}>
            <p className="text-muted">Loading…</p>
          </main>
        </>
      }
    >
      <Gate {...props} />
    </Suspense>
  );
}

async function Gate({ role, title, wide, children }: Props) {
  const user = await requireRole(role);
  return (
    <>
      <HeaderBar>
        <SectionNav sections={NAVIGATION[role]} />
        <div className="flex items-center gap-3">
          <Avatar name={user.name} />
          <SignOutButton />
        </div>
      </HeaderBar>
      <main id="main" className={width(wide)}>
        <div>
          <h1 className={titleClass}>{title}</h1>
          <p className="text-muted mt-1 text-sm">
            Signed in as {user.name} ({user.role})
          </p>
        </div>
        {!user.emailVerified && <VerifyEmailNotice email={user.email} />}
        {children}
      </main>
    </>
  );
}
