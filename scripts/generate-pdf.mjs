import path from "node:path";
import { chromium } from "playwright-core";

const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const HTML_PATH = path.join(process.cwd(), "PROJECT_DOCUMENTATION_AR.html");
const PDF_PATH = path.join(process.cwd(), "PROJECT_DOCUMENTATION_AR.pdf");

async function generate() {
  console.log("Launching browser to render HTML and verify images...");
  const browser = await chromium.launch({
    executablePath: CHROME_PATH,
    headless: true,
  });

  const page = await browser.newPage();
  await page.goto(`file:///${HTML_PATH.replace(/\\/g, "/")}`, { waitUntil: "networkidle" });

  // Verify all images loaded
  const imageStats = await page.evaluate(() => {
    const imgs = Array.from(document.querySelectorAll("img"));
    return {
      total: imgs.length,
      loaded: imgs.filter((i) => i.naturalWidth > 0).length,
      broken: imgs.filter((i) => i.naturalWidth === 0).map((i) => i.src),
    };
  });

  console.log(`Images check: ${imageStats.loaded}/${imageStats.total} loaded.`);
  if (imageStats.broken.length > 0) {
    console.warn("Broken images:", imageStats.broken);
  }

  // Generate PDF
  console.log("Generating PDF export...");
  await page.pdf({
    path: PDF_PATH,
    format: "A4",
    printBackground: true,
    displayHeaderFooter: false,
    margin: {
      top: "15mm",
      right: "12mm",
      bottom: "15mm",
      left: "12mm",
    },
  });

  console.log(`PDF successfully generated at: ${PDF_PATH}`);
  await browser.close();
}

generate().catch((err) => {
  console.error("PDF generation failed:", err);
  process.exit(1);
});
