import { eq } from "drizzle-orm";

import type { Db } from "../../db/client";
import { availabilityRule, service, staffService, user } from "../../db/schema";
import { DEMO_USERS } from "../auth/demo-users";
import { addStaffByEmail } from "./service";

const DEMO_SERVICES = [
  { name: "Consultation", durationMinutes: 30, bufferMinutes: 10, priceCents: 3000 },
  { name: "Full session", durationMinutes: 60, bufferMinutes: 15, priceCents: 5500 },
];

/** Makes the demo staff account bookable. Only adds what is missing, so edits are kept. */
export async function seedDemoCatalogue(db: Db) {
  const serviceIds: string[] = [];
  for (const demo of DEMO_SERVICES) {
    const [existing] = await db.select().from(service).where(eq(service.name, demo.name));
    const row = existing ?? (await db.insert(service).values(demo).returning())[0];
    serviceIds.push(row.id);
  }

  const { email } = DEMO_USERS.find((demo) => demo.role === "staff")!;
  const [account] = await db.select().from(user).where(eq(user.email, email));
  if (!account) return;
  const member = await addStaffByEmail(db, email);

  await db
    .insert(staffService)
    .values(serviceIds.map((serviceId) => ({ staffId: member.id, serviceId })))
    .onConflictDoNothing();

  const rules = await db
    .select()
    .from(availabilityRule)
    .where(eq(availabilityRule.staffId, member.id));
  if (rules.length === 0) {
    // Monday to Friday, 09:00 to 17:00.
    await db.insert(availabilityRule).values(
      [1, 2, 3, 4, 5].map((weekday) => ({
        staffId: member.id,
        weekday,
        startMinute: 9 * 60,
        endMinute: 17 * 60,
      })),
    );
  }
}
