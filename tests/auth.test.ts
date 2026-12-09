import { randomUUID } from "node:crypto";
import { eq, like } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";

import { createDb } from "@/db/client";
import { rateLimit, session, user } from "@/db/schema";
import { createAuth } from "@/features/auth/server";
import type { Email } from "@/features/notifications/mailer";
import { parseEnv } from "@/lib/env";

// Sends real HTTP-shaped requests to Better Auth, backed by a real, migrated Postgres.
const env = parseEnv(process.env);
const db = createDb(env.DATABASE_URL);
const outbox: Email[] = [];
const auth = createAuth(db, env, {
  mailer: {
    send: async (email) => {
      outbox.push(email);
    },
  },
});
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

/** The link inside the latest email to an address. */
function linkSentTo(email: string) {
  const message = outbox.findLast((sent) => sent.to === email);
  return new URL(message!.text.match(/https?:\/\/\S+\/api\/auth\/[^\s\]]+/)![0]);
}

describe("email links", () => {
  it("confirms an address through the emailed link", async () => {
    const email = newEmail();
    await post("/sign-up/email", { name: "New", email, password });
    expect((await findUser(email))?.emailVerified).toBe(false);

    await auth.handler(new Request(linkSentTo(email)));

    expect((await findUser(email))?.emailVerified).toBe(true);
  });

  it("resets a password once, and signs out old sessions", async () => {
    const email = newEmail();
    await post("/sign-up/email", { name: "New", email, password });
    const userId = (await findUser(email))!.id;
    await post("/request-password-reset", { email, redirectTo: "/reset-password" });
    const token = linkSentTo(email).pathname.split("/").pop();
    const newPassword = randomUUID();

    expect((await post("/reset-password", { token, newPassword })).status).toBe(200);

    expect(await db.query.session.findMany({ where: eq(session.userId, userId) })).toEqual([]);
    expect((await post("/sign-in/email", { email, password })).status).toBe(401);
    expect((await post("/sign-in/email", { email, password: newPassword })).status).toBe(200);
    expect((await post("/reset-password", { token, newPassword })).status).toBe(400);
  });

  it("does not reveal whether an address has an account", async () => {
    const before = outbox.length;
    const response = await post("/request-password-reset", { email: newEmail() });

    expect(response.status).toBe(200);
    expect(outbox).toHaveLength(before);
  });
});

describe("rate limiting", () => {
  it("blocks repeated password guesses from one address", async () => {
    const limited = createAuth(
      db,
      { ...env, RATE_LIMIT: "on" },
      { mailer: { send: async () => {} } },
    );
    // A documentation-range address, different on each run.
    const ip = `203.0.113.${Math.floor(Math.random() * 254) + 1}`;
    const guess = () =>
      limited.handler(
        new Request(`${env.BETTER_AUTH_URL}/api/auth/sign-in/email`, {
          method: "POST",
          headers: {
            "content-type": "application/json",
            origin: env.BETTER_AUTH_URL,
            "x-forwarded-for": ip,
          },
          body: JSON.stringify({ email: newEmail(), password: "wrong-password" }),
        }),
      );

    const statuses = [];
    for (let attempt = 0; attempt < 5; attempt++) statuses.push((await guess()).status);

    expect(statuses).toEqual([401, 401, 401, 429, 429]);
    await db.delete(rateLimit).where(like(rateLimit.key, `${ip}%`));
  });
});
