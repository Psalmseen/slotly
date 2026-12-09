import { sql } from "drizzle-orm";
import { connection } from "next/server";

import { getDb } from "@/db";

export async function GET() {
  // Always check at request time, never during the build.
  await connection();

  try {
    await getDb().execute(sql`select 1`);
    return Response.json({ status: "ok" });
  } catch (error) {
    console.error("Health check failed", error);
    return Response.json({ status: "unavailable" }, { status: 503 });
  }
}
