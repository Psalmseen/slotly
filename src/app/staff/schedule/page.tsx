import type { Metadata } from "next";
import { RoleArea } from "@/features/auth/components/role-area";
import { ScheduleEditor } from "@/features/availability/components/schedule-editor";
import { getMyStaffProfile } from "@/features/staff/queries";

export const metadata: Metadata = { title: "My schedule" };

export default function SchedulePage() {
  return (
    <RoleArea role="staff" title="My schedule">
      <MySchedule />
    </RoleArea>
  );
}

async function MySchedule() {
  const profile = await getMyStaffProfile();
  if (!profile) return <p>Your staff profile is not set up yet. Ask an admin to add you.</p>;

  return (
    <>
      <p className="text-sm opacity-70">
        Your services: {profile.services.map((service) => service.name).join(", ") || "none yet"}
      </p>
      <ScheduleEditor staffId={profile.id} rules={profile.rules} timeOff={profile.timeOff} />
    </>
  );
}
