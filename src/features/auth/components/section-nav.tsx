"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export type Section = {
  href:
    | "/account"
    | "/book"
    | "/admin"
    | "/admin/bookings"
    | "/admin/services"
    | "/admin/staff"
    | "/staff"
    | "/staff/schedule";
  label: string;
};

export function SectionNav({ sections }: { sections: Section[] }) {
  const path = usePathname();
  // `/staff` and `/admin` are pages of their own, so they stay unlit on the pages under them.
  const current = (href: string) =>
    path === href || (href !== "/staff" && href !== "/admin" && path.startsWith(`${href}/`));

  return (
    <nav aria-label="Sections" className="order-last flex w-full gap-1 sm:order-none sm:w-auto">
      {sections.map(({ href, label }) => (
        <Link
          key={href}
          href={href}
          aria-current={current(href) ? "page" : undefined}
          className="text-muted hover:text-foreground aria-[current]:bg-accent-soft aria-[current]:text-accent-text rounded-lg px-3 py-2 text-sm font-medium"
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
