import { expect, test } from "@playwright/test";

import { demoSignIn, signUpByApi } from "./helpers";
import { APP_URL, CRON_SECRET } from "./settings";

const homes = [
  { role: "admin", path: "/admin", heading: "Admin" },
  { role: "staff", path: "/staff", heading: "My calendar" },
  { role: "customer", path: "/account", heading: "My bookings" },
] as const;

for (const { role, path, heading } of homes) {
  test(`one click signs in the demo ${role}`, async ({ page }) => {
    await demoSignIn(page, role);
    await expect(page).toHaveURL(new RegExp(`${path}$`));
    await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
  });
}

test("signed-out visitors are sent to sign in", async ({ page }) => {
  for (const path of ["/account", "/staff", "/admin/bookings"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/sign-in/);
  }
});

test("a customer cannot open admin or staff pages", async ({ page }) => {
  await signUpByApi(page);
  for (const path of ["/admin/bookings", "/staff"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/account$/);
  }
});

test("another site cannot trigger a demo sign-in", async ({ request }) => {
  const response = await request.post("/api/demo/sign-in", {
    headers: { origin: "https://elsewhere.example" },
    form: { role: "admin" },
  });
  expect(response.status()).toBe(403);
});

test("only the scheduler can reset the demo", async ({ page }) => {
  expect((await page.request.post("/api/cron/reset")).status()).toBe(401);

  await signUpByApi(page);
  const reset = await page.request.post("/api/cron/reset", {
    headers: { authorization: `Bearer ${CRON_SECRET}`, origin: APP_URL },
  });
  expect(reset.status()).toBe(200);

  // The account made a moment ago is gone, and the demo accounts work again.
  await page.goto("/account");
  await expect(page).toHaveURL(/\/sign-in/);
  await demoSignIn(page, "customer");
});
