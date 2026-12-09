import { randomUUID } from "node:crypto";
import { eq, like } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";

import { createDb } from "@/db/client";
import { user } from "@/db/schema";
import { addRule, addTimeOff, removeRule, type Actor } from "@/features/availability/service";
import { addStaffByEmail, findStaff, removeStaff } from "@/features/staff/service";
import { parseEnv } from "@/lib/env";

// Runs against a real, migrated Postgres.
const db = createDb(parseEnv(process.env).DATABASE_URL);
const run = randomUUID();
const admin: Actor = { id: "an-admin", role: "admin" };

async function newUser(role: "customer" | "admin" = "customer", emailVerified = true) {
  const id = randomUUID();
  const email = `${id}@${run}.test`;
  await db.insert(user).values({ id, email, name: "Test", role, emailVerified });
  return { id, email };
}

async function newStaff() {
  const account = await newUser();
  const member = await addStaffByEmail(db, account.email);
  return { member, actor: { id: account.id, role: "staff" } satisfies Actor, account };
}

const roleOf = async (id: string) =>
  (await db.query.user.findFirst({ where: eq(user.id, id) }))?.role;

afterAll(async () => {
  await db.delete(user).where(like(user.email, `%@${run}.test`));
  await db.$client.end();
});

describe("staff", () => {
  it("promotes an account, and returns it to customer when removed", async () => {
    const { member, account } = await newStaff();
    expect(await roleOf(account.id)).toBe("staff");

    await removeStaff(db, member.id);
    expect(await roleOf(account.id)).toBe("customer");
    expect((await findStaff(db, { id: member.id }))?.active).toBe(false);

    const again = await addStaffByEmail(db, account.email);
    expect(again).toMatchObject({ id: member.id, active: true });
  });

  it("refuses an unknown email", async () => {
    await expect(addStaffByEmail(db, `nobody@${run}.test`)).rejects.toThrow(/sign up first/);
  });

  it("refuses an account whose email is not confirmed", async () => {
    const account = await newUser("customer", false);
    await expect(addStaffByEmail(db, account.email)).rejects.toThrow(/not confirmed/);
    expect(await roleOf(account.id)).toBe("customer");
  });

  it("never demotes an admin", async () => {
    const boss = await newUser("admin");
    await expect(addStaffByEmail(db, boss.email)).rejects.toThrow(/admin/);
    expect(await roleOf(boss.id)).toBe("admin");
  });
});

describe("weekly hours", () => {
  it("allows touching hours but not overlapping ones", async () => {
    const { member } = await newStaff();
    const add = (weekday: number, start: number, end: number) =>
      addRule(db, admin, { staffId: member.id, weekday, start, end });

    await add(1, 540, 720);
    await add(1, 720, 1020); // starts as the first ends
    await add(2, 540, 720); // same times, another day

    await expect(add(1, 600, 660)).rejects.toThrow(/overlap/);
  });

  it("lets staff change their own schedule only", async () => {
    const mine = await newStaff();
    const theirs = await newStaff();
    const hours = { weekday: 1, start: 540, end: 720 };

    const rule = await addRule(db, mine.actor, { staffId: mine.member.id, ...hours });

    await expect(addRule(db, theirs.actor, { staffId: mine.member.id, ...hours })).rejects.toThrow(
      /cannot change/,
    );
    await expect(removeRule(db, theirs.actor, rule.id)).rejects.toThrow(/cannot change/);
    expect((await findStaff(db, { id: mine.member.id }))?.rules).toHaveLength(1);
  });

  it("does not let a customer change a schedule", async () => {
    const { member, account } = await newStaff();
    await expect(
      addRule(
        db,
        { id: account.id, role: "customer" },
        { staffId: member.id, weekday: 1, start: 540, end: 720 },
      ),
    ).rejects.toThrow(/cannot change/);
  });
});

describe("time off", () => {
  it("stores local times as UTC instants", async () => {
    const { member, actor } = await newStaff();
    const entry = await addTimeOff(
      db,
      actor,
      { staffId: member.id, startsAt: "2099-07-01T09:00", endsAt: "2099-07-01T17:00", reason: "" },
      "Europe/London",
    );

    expect(entry.startsAt.toISOString()).toBe("2099-07-01T08:00:00.000Z");
    expect((await findStaff(db, { id: member.id }))?.timeOff).toHaveLength(1);
  });
});
