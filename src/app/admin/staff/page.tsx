import type { Metadata } from "next";
import Link from "next/link";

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
      <ul className="divide-foreground/10 flex flex-col divide-y">
        {members.map((member) => {
          const blockers = bookingBlockers(member);
          return (
            <li key={member.id} className="flex items-center justify-between gap-4 py-2">
              <div>
                <p className="font-medium">{member.name}</p>
                <p className="text-sm opacity-70">
                  {blockers.length === 0 ? "Bookable" : blockers.join(" · ")}
                </p>
              </div>
              <Link href={`/admin/staff/${member.id}`} className="underline">
                Manage<span className="sr-only"> {member.name}</span>
              </Link>
            </li>
          );
        })}
      </ul>
      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Add a staff member</h2>
        <p className="text-sm opacity-70">
          They need an account with a confirmed email address first.
        </p>
        <AddStaffForm />
      </section>
    </>
  );
}
