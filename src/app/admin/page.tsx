import type { Metadata } from "next";
import Link from "next/link";

import { Icon, IconTile, type IconName } from "@/components/icon";
import { cardClass, liftClass, sectionTitleClass } from "@/components/ui";
import { RoleArea } from "@/features/auth/components/role-area";
import { getAllBookings } from "@/features/booking/queries";
import { getServices } from "@/features/services/queries";
import { getStaffList } from "@/features/staff/queries";
import { getBusiness } from "@/lib/business";
import { formatPrice } from "@/lib/money";
import { formatDateTime } from "@/lib/time";

export const metadata: Metadata = { title: "Admin" };

export default function AdminPage() {
  return (
    <RoleArea role="admin" title="Admin" wide>
      <Overview />
    </RoleArea>
  );
}

async function Overview() {
  const [{ upcoming }, services, staff] = await Promise.all([
    getAllBookings(),
    getServices(),
    getStaffList(),
  ]);
  const { timeZone, currency } = getBusiness();
  const value = upcoming.reduce((total, booking) => total + booking.priceCents, 0);

  const stats: { icon: IconName; label: string; value: string }[] = [
    { icon: "calendar", label: "Upcoming bookings", value: String(upcoming.length) },
    { icon: "tag", label: "Value booked", value: formatPrice(value, currency) },
    {
      icon: "clock",
      label: "Active services",
      value: String(services.filter((service) => service.active).length),
    },
    { icon: "users", label: "Staff", value: String(staff.length) },
  ];
  const areas = [
    { href: "/admin/bookings", title: "All bookings", text: "See what is coming up and cancel." },
    { href: "/admin/services", title: "Manage services", text: "Prices, length and buffer time." },
    { href: "/admin/staff", title: "Manage staff", text: "Who works when, and what they offer." },
  ] as const;

  return (
    <>
      <ul className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((stat) => (
          <li key={stat.label} className={`${cardClass} flex flex-col gap-3 p-5`}>
            <IconTile name={stat.icon} />
            <p>
              <span className="block text-3xl font-bold tracking-tight">{stat.value}</span>
              <span className="text-muted block text-sm">{stat.label}</span>
            </p>
          </li>
        ))}
      </ul>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <section className={`${cardClass} p-5`}>
          <h2 className={sectionTitleClass}>Next up</h2>
          {upcoming.length === 0 && <p className="text-muted mt-3">No upcoming bookings.</p>}
          <ul className="divide-line mt-2 divide-y">
            {upcoming.slice(0, 5).map((booking) => (
              <li key={booking.id} className="flex flex-wrap justify-between gap-x-4 py-3 text-sm">
                <span>
                  <span className="font-semibold">{booking.customerName}</span>
                  <span className="text-muted">
                    {" "}
                    · {booking.serviceName} with {booking.staffName}
                  </span>
                </span>
                <span className="text-muted">{formatDateTime(booking.startsAt, timeZone)}</span>
              </li>
            ))}
          </ul>
        </section>

        <ul className="flex flex-col gap-3">
          {areas.map((area) => (
            <li key={area.href}>
              <Link href={area.href} className={`${liftClass} flex items-center gap-3 p-4`}>
                <span className="flex-1">
                  <span className="block font-semibold">{area.title}</span>
                  <span className="text-muted block text-sm">{area.text}</span>
                </span>
                <Icon name="chevron" className="text-muted size-4" />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
