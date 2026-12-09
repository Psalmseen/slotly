import type { Metadata } from "next";
import Link from "next/link";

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
        <p role="status" className="text-green-700 dark:text-green-400">
          {DONE[done]}
        </p>
      )}
      <Link href="/book" className="underline">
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
