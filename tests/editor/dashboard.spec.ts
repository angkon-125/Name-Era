import { expect, test } from "@playwright/test";

test("shows the local editorial inventory and protects approval", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/Local Editorial Dashboard/);
  await expect(page.getByText("Research stays separate")).toBeVisible();
  await expect(page.getByText("Total records")).toBeVisible();
  await expect(page.getByText("16", { exact: true }).first()).toBeVisible();
  await page.getByRole("button", { name: "Inspect" }).first().click();
  await expect(page.getByText("Record inspection", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Approve one record" })).toBeVisible();
  await page.getByRole("button", { name: "Approve one record" }).click();
  await page.getByLabel("Reviewer identity").fill("Test owner");
  await page.getByLabel("Review date").fill("2026-12-24");
  await page.getByLabel("Source locator").fill("Test locator");
  await page.getByLabel("Supported claims").fill("Test claim");
  await page.getByRole("button", { name: "Approve one record" }).click();
  await expect(page.getByText(/Approval requires typing APPROVE/)).toBeVisible();
  await page.getByRole("button", { name: "Close record" }).click();
  await page.getByRole("button", { name: "Switch color theme" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});

test("filters records without changing the source corpus", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Search records").fill("Noor");
  await expect(page.getByRole("row").filter({ hasText: "noor-ar-001" })).toBeVisible();
  await expect(page.locator("tbody tr")).toHaveCount(1);
});
