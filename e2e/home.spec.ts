import { expect, test } from "@playwright/test";

test("home page shows the club name", async ({ page }) => {
  await page.goto("/");

  await expect(
    page.getByRole("heading", { name: "FI-g Jam Club" })
  ).toBeVisible();
});
