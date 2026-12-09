import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";

import { newEmail, openFirstService, signUpByApi, slotLinks, subjectsFor } from "./helpers";

test("a new customer books, moves and cancels, and is emailed each time", async ({ page }) => {
  const email = newEmail();
  await openFirstService(page);
  await slotLinks(page).first().click();
  await page.getByRole("link", { name: "create an account" }).click();

  await page.getByLabel("Name").fill("Robin Tester");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(randomUUID());
  await page.getByRole("button", { name: "Create account" }).click();

  // Sign-up returns to the time that was picked.
  await page.getByRole("button", { name: "Confirm booking" }).click();
  await expect(page.getByText("Your appointment is booked.")).toBeVisible();

  await page.getByRole("link", { name: "Reschedule" }).click();
  await slotLinks(page).nth(3).click();
  await page.getByRole("button", { name: "Move booking" }).click();
  await expect(page).toHaveURL(/done=moved/);

  await page.locator("summary", { hasText: "Cancel" }).filter({ visible: true }).click();
  await page.getByRole("button", { name: "Yes, cancel it" }).click();
  await expect(page).toHaveURL(/done=cancelled/);

  await expect
    .poll(() => subjectsFor(page, email))
    .toEqual(["Confirm your email for Slotly", "Booked", "Moved", "Cancelled"]);
});

test("when two people confirm the same time, only one gets it", async ({ browser }) => {
  const first = await (await browser.newContext()).newPage();
  const second = await (await browser.newContext()).newPage();
  await signUpByApi(first);
  await signUpByApi(second);

  await openFirstService(first);
  await slotLinks(first).last().click();
  await expect(first.getByRole("button", { name: "Confirm booking" })).toBeVisible();
  // Both are now looking at the same free time.
  await second.goto(first.url());
  await expect(second.getByRole("button", { name: "Confirm booking" })).toBeVisible();

  await first.getByRole("button", { name: "Confirm booking" }).click();
  await expect(first.getByText("Your appointment is booked.")).toBeVisible();

  await second.getByRole("button", { name: "Confirm booking" }).click();
  await expect(second.getByText("That time was just taken. Pick another.")).toBeVisible();

  await first.context().close();
  await second.context().close();
});
