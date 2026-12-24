import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { chromium } from "@playwright/test";
import { createEditorServer } from "./server";

async function main() {
  const root = process.cwd();
  const output = join(root, "artifacts", "phase12");
  await mkdir(output, { recursive: true });
  const editor = createEditorServer({ port: 3102 });
  await new Promise<void>((resolve, reject) => {
    editor.server.once("error", reject);
    editor.server.listen(editor.port, editor.host, resolve);
  });
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1100 }, deviceScaleFactor: 1 });
    await page.goto("http://127.0.0.1:3102/", { waitUntil: "networkidle" });
    await page.screenshot({ path: join(output, "dashboard-light.png"), fullPage: true });
    await page.evaluate(() => { document.documentElement.dataset.theme = "dark"; });
    await page.screenshot({ path: join(output, "dashboard-dark.png"), fullPage: true });
  } finally {
    await browser.close();
    await new Promise<void>((resolve) => editor.server.close(() => resolve()));
  }
}

main().catch((error: unknown) => { console.error(error); process.exitCode = 1; });
