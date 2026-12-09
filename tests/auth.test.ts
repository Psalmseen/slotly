import { randomUUID } from "node:crypto";
import { eq, like } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";

import { createDb } from "@/db/client";
import { user } from "@/db/schema";
import { createAuth } from "@/features/auth/server";
import { parseEnv } from "@/lib/env";

// Sends real HTTP-shaped requests to Better Auth, backed by a real, migrated Postgres.
const env = parseEnv(process.env);
const db = createDb(env.DATABASE_URL);
const auth = createAuth(db, env);
const run = randomUUID();
const newEmail = () => `${randomUUID()}@${run}.test`;
const password = randomUUID();

function post(path: string, body: unknown, cookie?: string) {
  return auth.handler(
    new Request(new URL(`/api/auth${path}`, env.BETTER_AUTH_URL), {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: new URL(env.BETTER_AUTH_URL).origin,
        ...(cookie && { cookie }),
      },
      body: JSON.stringify(body),
    }),
  );
}

const findUser = (email: string) => db.query.user.findFirst({ where: eq(user.email, email) });

afterAll(async () => {
  await db.delete(user).where(like(user.email, `%@${run}.test`));
  await db.$client.end();
});

describe("accounts", () => {
  it("makes every new account a customer", async () => {
    const email = newEmail();
    const response = await post("/sign-up/email", { name: "New", email, password });

    expect(response.status).toBe(200);
    expect((await findUser(email))?.role).toBe("customer");
  });

  it("does not let a visitor sign up as an admin", async () => {
    const email = newEmail();
    await post("/sign-up/email", { name: "Eve", email, password, role: "admin" });

    // The account is created, but the role sent by the client is dropped.
    expect((await findUser(email))?.role).toBe("customer");
  });

  it("does not let a signed-in user change their own role", async () => {
    const email = newEmail();
    const signUp = await post("/sign-up/email", { name: "Eve", email, password });
    const cookie = signUp.headers
      .getSetCookie()
      .map((value) => value.split(";")[0])
      .join("; ");

    const response = await post("/update-user", { role: "admin" }, cookie);

    expect(response.status).toBe(400);
    expect((await findUser(email))?.role).toBe("customer");
  });

  it("rejects a wrong password", async () => {
    const email = newEmail();
    await post("/sign-up/email", { name: "New", email, password });

    const response = await post("/sign-in/email", { email, password: `${password}-wrong` });

    expect(response.status).toBe(401);
  });
});
