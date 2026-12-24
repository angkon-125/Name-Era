import { expect, test } from "@playwright/test";

test("home search shows a real source-checked preview result", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /আপনার নামের অর্থ কী/ })).toBeVisible();
  const input = page.getByRole("searchbox");
  await input.fill("Noor");
  await expect(page.getByRole("link", { name: /Noor/ }).first()).toBeVisible();
});

test("full-name analysis keeps a compound and unknown part", async ({ page }) => {
  await page.goto("/analyze");
  await page.getByLabel("Type a full name").fill("Abdul Rahman Zaman");
  await expect(page.getByText("compound kept intact")).toBeVisible();
  await expect(page.getByText("Unknown part")).toBeVisible();
});

test("mobile viewport keeps the primary controls usable", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/explore");
  await expect(page.getByRole("button", { name: /Open navigation/ })).toBeVisible();
  await expect(page.locator("body")).toBeVisible();
});

test("renders documented RTL script with explicit direction isolation", async ({ page }) => {
  await page.goto("/name/noor");
  const arabic = page.locator('[lang="ar"]').first();
  await expect(arabic).toBeVisible();
  await expect(arabic).toHaveAttribute("dir", "rtl");
});
