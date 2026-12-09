import { asc, eq } from "drizzle-orm";

import type { Db } from "../../db/client";
import { service } from "../../db/schema";
import { DomainError } from "../../lib/errors";
import type { ServiceInput } from "./schema";

const columns = ({ price, ...input }: ServiceInput) => ({ ...input, priceCents: price });

export function listServices(db: Db) {
  return db.select().from(service).orderBy(asc(service.name));
}

export async function findService(db: Db, id: string) {
  const [found] = await db.select().from(service).where(eq(service.id, id));
  return found;
}

export async function createService(db: Db, input: ServiceInput) {
  const [created] = await db.insert(service).values(columns(input)).returning();
  return created;
}

export async function updateService(db: Db, id: string, input: ServiceInput) {
  const updated = await db
    .update(service)
    .set(columns(input))
    .where(eq(service.id, id))
    .returning();
  if (updated.length === 0) throw new DomainError("That service no longer exists.");
}
