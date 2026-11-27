import { expect, test } from "@playwright/test";

test("landing page shows the hero and past sessions", async ({ page }) => {
  await page.goto("/");

  await expect(
    page.getByRole("heading", { level: 1, name: /play together/iu })
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "Join the club" })).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Past sessions" })
  ).toBeVisible();
});
