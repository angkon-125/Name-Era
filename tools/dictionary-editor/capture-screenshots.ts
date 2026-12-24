import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { chromium } from "@playwright/test";

async function main() {
  const root = process.cwd();
  const output = join(root, "artifacts", "phase11");
  await mkdir(output, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  await page.goto("http://127.0.0.1:3100/", { waitUntil: "networkidle" });
  await page.screenshot({ path: join(output, "dashboard-light.png"), fullPage: true });
  await page.evaluate(() => { document.documentElement.dataset.theme = "dark"; });
  await page.screenshot({ path: join(output, "dashboard-dark.png"), fullPage: true });
  await browser.close();
}

main().catch((error: unknown) => { console.error(error); process.exitCode = 1; });
