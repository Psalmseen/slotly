import { RoleArea } from "@/features/auth/components/role-area";
import { ScheduleEditor } from "@/features/availability/components/schedule-editor";
import { BookingList } from "@/features/booking/components/booking-list";
import { getStaffBookings } from "@/features/booking/queries";
import { getMyStaffProfile } from "@/features/staff/queries";

export default function StaffPage() {
  return (
    <RoleArea role="staff" title="My schedule">
      <MySchedule />
    </RoleArea>
  );
}

async function MySchedule() {
  const profile = await getMyStaffProfile();
  const { upcoming } = await getStaffBookings();
  if (!profile) return <p>Your staff profile is not set up yet. Ask an admin to add you.</p>;

  return (
    <>
      <p className="text-sm opacity-70">
        Your services: {profile.services.map((service) => service.name).join(", ") || "none yet"}
      </p>
      <BookingList
        title="Upcoming appointments"
        empty="No upcoming appointments."
        bookings={upcoming}
        viewer="staff"
        actions
      />
      <ScheduleEditor staffId={profile.id} rules={profile.rules} timeOff={profile.timeOff} />
    </>
  );
}
