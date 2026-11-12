import path from "node:path";
import { chromium } from "playwright-core";

const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const HTML_PATH = path.join(process.cwd(), "PRESENTATION.html");
const PDF_PATH = path.join(process.cwd(), "SMART_MEDICATION_PRESENTATION.pdf");

async function generate() {
  console.log("Launching browser to verify presentation slides...");
  const browser = await chromium.launch({
    executablePath: CHROME_PATH,
    headless: true,
  });

  const page = await browser.newPage({
    viewport: { width: 1920, height: 1080 },
    deviceScaleFactor: 1.5,
  });

  await page.goto(`file:///${HTML_PATH.replace(/\\/g, "/")}`, { waitUntil: "networkidle" });

  const stats = await page.evaluate(() => {
    const slides = document.querySelectorAll(".slide-frame");
    const imgs = document.querySelectorAll("img");
    return {
      slidesCount: slides.length,
      imagesTotal: imgs.length,
      imagesLoaded: Array.from(imgs).filter((i) => i.naturalWidth > 0).length,
    };
  });

  console.log(`Presentation check: ${stats.slidesCount} slides, ${stats.imagesLoaded}/${stats.imagesTotal} images loaded.`);

  console.log("Rendering 16:9 Landscape Presentation PDF...");
  await page.pdf({
    path: PDF_PATH,
    format: "A4",
    landscape: true,
    printBackground: true,
    displayHeaderFooter: false,
    margin: {
      top: "8mm",
      right: "8mm",
      bottom: "8mm",
      left: "8mm",
    },
  });

  console.log(`Presentation PDF exported cleanly to: ${PDF_PATH}`);
  await browser.close();
}

generate().catch((err) => {
  console.error("Presentation PDF export failed:", err);
  process.exit(1);
});
