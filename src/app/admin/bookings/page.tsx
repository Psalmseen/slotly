import type { Metadata } from "next";
import { RoleArea } from "@/features/auth/components/role-area";
import { BookingList } from "@/features/booking/components/booking-list";
import { getAllBookings } from "@/features/booking/queries";

export const metadata: Metadata = { title: "All bookings" };

export default function AdminBookingsPage() {
  return (
    <RoleArea role="admin" title="Bookings">
      <Bookings />
    </RoleArea>
  );
}

async function Bookings() {
  const { upcoming, past } = await getAllBookings();
  return (
    <>
      <BookingList
        title="Upcoming"
        empty="No upcoming bookings."
        bookings={upcoming}
        viewer="admin"
        actions
      />
      {past.length > 0 && (
        <BookingList title="Past and cancelled" empty="" bookings={past} viewer="admin" />
      )}
    </>
  );
}
