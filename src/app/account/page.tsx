import type { Metadata } from "next";
import Link from "next/link";

import { primaryClass } from "@/components/ui";
import { RoleArea } from "@/features/auth/components/role-area";
import { BookingList } from "@/features/booking/components/booking-list";
import { getMyBookings } from "@/features/booking/queries";

const DONE: Record<string, string> = {
  booked: "Your appointment is booked.",
  moved: "Your appointment has been moved.",
  cancelled: "Your appointment has been cancelled.",
};

export const metadata: Metadata = { title: "My bookings" };

export default function AccountPage({ searchParams }: PageProps<"/account">) {
  return (
    <RoleArea role="customer" title="My bookings">
      <MyBookings searchParams={searchParams} />
    </RoleArea>
  );
}

async function MyBookings({ searchParams }: Pick<PageProps<"/account">, "searchParams">) {
  const { done } = await searchParams;
  const { upcoming, past } = await getMyBookings();

  return (
    <>
      {typeof done === "string" && DONE[done] && (
        <p
          role="status"
          className="rounded-xl border border-green-600/40 bg-green-600/10 px-4 py-3 text-sm font-medium"
        >
          {DONE[done]}
        </p>
      )}
      <Link href="/book" className={`${primaryClass} self-start`}>
        Book an appointment
      </Link>
      <BookingList
        title="Upcoming"
        empty="You have no upcoming bookings."
        bookings={upcoming}
        viewer="customer"
        actions
      />
      {past.length > 0 && (
        <BookingList title="Past and cancelled" empty="" bookings={past} viewer="customer" />
      )}
    </>
  );
}
