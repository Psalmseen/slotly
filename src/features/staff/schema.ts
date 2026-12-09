import { z } from "zod";

export const addStaffSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address")),
});

export const staffServicesSchema = z.object({
  staffId: z.uuid(),
  serviceIds: z.array(z.uuid()),
});
