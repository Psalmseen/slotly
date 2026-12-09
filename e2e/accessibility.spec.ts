// Automated checks catch only part of accessibility, but they stop easy regressions.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { demoSignIn, openFirstService, slotLinks } from "./helpers";

async function check(page: Page) {
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.waitForLoadState("networkidle");
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  const found = violations.map(
    ({ id, nodes }) => `${id}: ${nodes.map((node) => node.target.join(" ")).join(", ")}`,
  );
  expect.soft(found, page.url()).toEqual([]);
}

async function checkAll(page: Page, paths: string[]) {
  for (const path of paths) {
    await page.goto(path);
    await check(page);
  }
}

/** Follows the first matching link, then checks where it leads. */
async function checkLinked(page: Page, from: string, name: RegExp) {
  await page.goto(from);
  await page.getByRole("link", { name }).first().click();
  await expect(page).not.toHaveURL(new RegExp(`${from}$`));
  await check(page);
}

for (const colorScheme of ["light", "dark"] as const) {
  test.describe(`${colorScheme} mode`, () => {
    test.use({ colorScheme });

    test("public pages", async ({ page }) => {
      await checkAll(page, [
        "/",
        "/sign-in",
        "/sign-up",
        "/forgot-password",
        "/reset-password",
        "/book",
        "/no-such-page",
      ]);
      await openFirstService(page);
      await slotLinks(page).first().click();
      await check(page);
    });

    test("customer pages", async ({ page }) => {
      await demoSignIn(page, "customer");
      await checkAll(page, ["/account"]);
      await checkLinked(page, "/account", /^Reschedule/);
    });

    test("staff pages", async ({ page }) => {
      await demoSignIn(page, "staff");
      await checkAll(page, ["/staff", "/staff?view=week", "/staff/schedule"]);
    });

    test("admin pages", async ({ page }) => {
      await demoSignIn(page, "admin");
      await checkAll(page, ["/admin", "/admin/bookings", "/admin/services", "/admin/staff"]);
      await checkLinked(page, "/admin/services", /Edit|Consultation/);
      await checkLinked(page, "/admin/staff", /Manage|Sam Staff/);
    });
  });
}

test("keyboard users can skip to the content", async ({ page }) => {
  await page.goto("/book");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#main$/);
});
