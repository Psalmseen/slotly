// Redraws the README images: `npm run screenshots` (after `npm run build`).
import { expect, test, type Page } from "@playwright/test";

import { demoSignIn, openFirstService, slotLinks } from "./helpers";

test.skip(!process.env.SCREENSHOTS, "only run to redraw the README images");
test.use({ colorScheme: "light", viewport: { width: 1200, height: 760 } });

async function shoot(page: Page, name: string) {
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.waitForLoadState("networkidle");
  await page.screenshot({ path: `docs/screenshots/${name}.png` });
}

test("booking", async ({ page }) => {
  await demoSignIn(page, "customer");
  await openFirstService(page);
  await slotLinks(page).nth(2).click();
  await expect(page.getByRole("button", { name: "Confirm booking" })).toBeVisible();
  await shoot(page, "booking");
});

test("staff calendar", async ({ page }) => {
  await demoSignIn(page, "staff");
  await page.goto("/staff?view=week");
  await shoot(page, "calendar");
});

test("admin bookings", async ({ page }) => {
  await demoSignIn(page, "admin");
  await page.goto("/admin/bookings");
  await shoot(page, "admin");
});
