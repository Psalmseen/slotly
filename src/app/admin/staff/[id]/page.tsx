import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { cardClass, sectionTitleClass } from "@/components/ui";
import { RoleArea } from "@/features/auth/components/role-area";
import { ScheduleEditor } from "@/features/availability/components/schedule-editor";
import { getServices } from "@/features/services/queries";
import { bookingBlockers } from "@/features/staff/bookable";
import { RemoveStaffForm } from "@/features/staff/components/remove-staff-form";
import { StaffServicesForm } from "@/features/staff/components/staff-services-form";
import { getStaffMember } from "@/features/staff/queries";

export const metadata: Metadata = { title: "Manage staff member" };

export default function StaffMemberPage({ params }: PageProps<"/admin/staff/[id]">) {
  return (
    <RoleArea role="admin" title="Manage staff member">
      <Member params={params} />
    </RoleArea>
  );
}

async function Member({ params }: Pick<PageProps<"/admin/staff/[id]">, "params">) {
  const { id } = await params;
  const [member, services] = await Promise.all([getStaffMember(id), getServices()]);
  if (!member) notFound();
  const blockers = bookingBlockers(member);

  return (
    <>
      <div>
        <h2 className="text-xl font-semibold">{member.name}</h2>
        <p className="text-muted text-sm">{member.email}</p>
        <p className="mt-2 font-medium">
          {blockers.length === 0 ? "Bookable" : `Not bookable: ${blockers.join(", ")}`}
        </p>
      </div>

      <section className={`${cardClass} flex flex-col gap-4 p-5`}>
        <h2 className={sectionTitleClass}>Services</h2>
        {services.length === 0 ? (
          <p>Add a service first.</p>
        ) : (
          <StaffServicesForm
            key={member.id}
            staffId={member.id}
            services={services.map(({ id, name, active }) => ({ id, name, active }))}
            selected={member.services.map((service) => service.id)}
          />
        )}
      </section>

      <ScheduleEditor
        key={member.id}
        staffId={member.id}
        rules={member.rules}
        timeOff={member.timeOff}
      />

      {member.active && <RemoveStaffForm staffId={member.id} name={member.name} />}
    </>
  );
}
