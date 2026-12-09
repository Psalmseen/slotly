import type { Role } from "./roles";

export const DEMO_USERS: { name: string; email: string; role: Role }[] = [
  { name: "Ada Admin", email: "admin@slotly.test", role: "admin" },
  { name: "Sam Staff", email: "staff@slotly.test", role: "staff" },
  { name: "Casey Customer", email: "customer@slotly.test", role: "customer" },
];
