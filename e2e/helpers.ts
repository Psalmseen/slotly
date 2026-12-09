import { randomUUID } from "node:crypto";
import { expect, type Page } from "@playwright/test";

import { APP_URL, mailUrl } from "./settings";

export const newEmail = () => `e2e-${randomUUID()}@slotly.test`;

/** Creates a customer and leaves the page signed in as them. */
export async function signUpByApi(page: Page) {
  const response = await page.request.post("/api/auth/sign-up/email", {
    headers: { origin: APP_URL },
    data: { name: "Robin Tester", email: newEmail(), password: randomUUID() },
  });
  expect(response.ok()).toBe(true);
}

export async function demoSignIn(page: Page, role: "admin" | "staff" | "customer") {
  await page.goto("/sign-in");
  await page.getByRole("button", { name: `Sign in as ${role}` }).click();
  await expect(page).not.toHaveURL(/sign-in/);
}

/** Opens the slot list of the first service. */
export async function openFirstService(page: Page) {
  await page.goto("/book");
  await page
    .getByRole("link", { name: /^Choose/ })
    .first()
    .click();
}

/** Free times are links named like "09:15 on Monday 4 May". */
export const slotLinks = (page: Page) => page.getByRole("link", { name: /^\d\d:\d\d on / });

/** Subjects of the mail an address has received, oldest first. */
export async function subjectsFor(page: Page, email: string) {
  const query = encodeURIComponent(`to:${email}`);
  const response = await page.request.get(`${mailUrl()}/api/v1/search?query=${query}`);
  const { messages } = (await response.json()) as {
    messages: { Subject: string; Created: string }[];
  };
  return messages
    .sort((a, b) => a.Created.localeCompare(b.Created))
    .map((message) => message.Subject.split(":")[0]);
}
