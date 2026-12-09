export const ROLES = ["customer", "staff", "admin"] as const;
export type Role = (typeof ROLES)[number];

/** The one area each role may use. */
export const ROLE_HOME = {
  customer: "/account",
  staff: "/staff",
  admin: "/admin",
} as const satisfies Record<Role, string>;
