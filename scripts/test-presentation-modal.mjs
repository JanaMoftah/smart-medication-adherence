import { chromium } from "playwright-core";
import fs from "fs";

async function run() {
  const edgePath = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
  const chromePath = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
  const executablePath = fs.existsSync(edgePath) ? edgePath : chromePath;

  console.log("Launching browser via:", executablePath);
  const browser = await chromium.launch({
    executablePath,
    headless: true,
  });

  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  });

  const page = await context.newPage();

  console.log("Navigating to http://localhost:3000/ ...");
  await page.goto("http://localhost:3000/", { waitUntil: "domcontentloaded", timeout: 30000 });

  // Check if floating presentation button exists
  const fab = page.locator("aside button[aria-haspopup='dialog']");
  await fab.waitFor({ state: "visible", timeout: 10000 });
  console.log("Floating button found and visible!");

  // Take screenshot with FAB visible
  await page.screenshot({ path: "public/manual-assets/screenshots/fab_visible.png" });
  console.log("Saved fab_visible.png");

  // Wait a moment for React hydration
  await page.waitForTimeout(1500);

  // Click the FAB to open modal
  console.log("Clicking floating presentation button...");
  await fab.click();

  // Wait for modal dialog
  const modal = page.locator("div[role='dialog'][aria-labelledby='presentation-modal-title']");
  await modal.waitFor({ state: "visible", timeout: 10000 });
  console.log("Modal opened successfully!");

  // Check iframe
  const iframe = modal.locator("iframe");
  await iframe.waitFor({ state: "visible", timeout: 10000 });
  console.log("Iframe rendered successfully!");

  // Wait a couple seconds for presentation deck to render slides inside iframe
  await page.waitForTimeout(3000);

  // Take screenshot with Modal open showing the slides
  await page.screenshot({ path: "public/manual-assets/screenshots/presentation_modal_open.png" });
  console.log("Saved presentation_modal_open.png");

  // Test Escape key closes modal
  await page.keyboard.press("Escape");
  await modal.waitFor({ state: "hidden", timeout: 5000 });
  console.log("Modal dismissed on Escape key successfully!");

  await browser.close();
  console.log("All modal tests passed successfully!");
}

run().catch((err) => {
  console.error("Test failed:", err);
  process.exit(1);
});
