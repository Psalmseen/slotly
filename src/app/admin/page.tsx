import type { Metadata } from "next";
import { RoleArea } from "@/features/auth/components/role-area";

export const metadata: Metadata = { title: "Admin" };

export default function AdminPage() {
  return (
    <RoleArea role="admin" title="Admin">
      <p>
        Add services, then add staff and give them services and working hours. Customers can then
        book them.
      </p>
    </RoleArea>
  );
}
