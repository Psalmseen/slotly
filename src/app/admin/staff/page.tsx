import type { Metadata } from "next";
import Link from "next/link";

import { cardClass, secondaryButtonClass, sectionTitleClass } from "@/components/ui";
import { RoleArea } from "@/features/auth/components/role-area";
import { bookingBlockers } from "@/features/staff/bookable";
import { AddStaffForm } from "@/features/staff/components/add-staff-form";
import { getStaffList } from "@/features/staff/queries";

export const metadata: Metadata = { title: "Staff" };

export default function StaffListPage() {
  return (
    <RoleArea role="admin" title="Staff">
      <StaffList />
    </RoleArea>
  );
}

async function StaffList() {
  const members = await getStaffList();

  return (
    <>
      {members.length === 0 && <p>No staff yet.</p>}
      <ul className={`${cardClass} divide-line flex flex-col divide-y px-5 empty:hidden`}>
        {members.map((member) => {
          const blockers = bookingBlockers(member);
          return (
            <li key={member.id} className="flex items-center justify-between gap-4 py-4">
              <div>
                <p className="font-semibold">{member.name}</p>
                <p className="text-muted text-sm">
                  {blockers.length === 0 ? "Bookable" : blockers.join(" · ")}
                </p>
              </div>
              <Link href={`/admin/staff/${member.id}`} className={secondaryButtonClass}>
                Manage<span className="sr-only"> {member.name}</span>
              </Link>
            </li>
          );
        })}
      </ul>
      <section className={`${cardClass} flex flex-col gap-4 p-5`}>
        <h2 className={sectionTitleClass}>Add a staff member</h2>
        <p className="text-muted text-sm">
          They need an account with a confirmed email address first.
        </p>
        <AddStaffForm />
      </section>
    </>
  );
}
