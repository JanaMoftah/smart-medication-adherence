import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";

const BASE_URL = "http://localhost:3000";
const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const OUTPUT_DIR = path.join(process.cwd(), "public", "manual-assets", "screenshots");

fs.mkdirSync(OUTPUT_DIR, { recursive: true });

async function capture() {
  console.log("Launching browser for screenshot capture...");
  const browser = await chromium.launch({
    executablePath: CHROME_PATH,
    headless: true,
  });

  const context = await browser.newContext({
    viewport: { width: 1366, height: 850 },
    deviceScaleFactor: 1.5,
    locale: "ar-EG",
  });

  // Inject Arabic language & patient demo mode by default
  await context.addInitScript(() => {
    localStorage.setItem("smartmed_language", "ar");
    localStorage.setItem("smart_med_demo_user", "PATIENT");
  });

  const page = await context.newPage();

  async function snap(relPath, filename, preAction = null, waitExtra = 1500) {
    console.log(`Navigating to ${relPath} -> ${filename}...`);
    await page.goto(`${BASE_URL}${relPath}`, { waitUntil: "domcontentloaded" });
    if (preAction) {
      await preAction(page);
    }
    await page.waitForTimeout(waitExtra);
    const dest = path.join(OUTPUT_DIR, filename);
    await page.screenshot({ path: dest, fullPage: false });
    console.log(`Saved ${filename}`);
  }

  try {
    // 1. Landing Page
    await page.addInitScript(() => {
      localStorage.removeItem("smart_med_demo_user");
      localStorage.setItem("smartmed_language", "ar");
    });
    await snap("/", "01_landing.png", null, 1000);

    // 2. Login Page
    await snap("/login", "02_login.png", null, 1000);

    // Switch to Demo Patient
    await page.addInitScript(() => {
      localStorage.setItem("smart_med_demo_user", "PATIENT");
      localStorage.setItem("smartmed_language", "ar");
    });

    // 3. Dashboard
    await snap("/dashboard", "03_dashboard.png", null, 2000);

    // 4. Medications
    await snap("/medications", "04_medications.png", null, 1500);

    // 5. Add Medication Form
    await snap("/medications/new", "05_medication_new.png", null, 1500);

    // 6. Medication Safety Alert (Duplicate Ingredient)
    await snap("/medications/new", "06_medication_safety_alert.png", async (p) => {
      // Find quick-fill Cidophage sample or enter Cidophage
      const cidoBtn = p.getByRole("button", { name: /Cidophage|سيدوفاج/i });
      if (await cidoBtn.count() > 0) {
        await cidoBtn.first().click();
      } else {
        const nameInput = p.locator('input[name="name"], input#name');
        if (await nameInput.count() > 0) {
          await nameInput.fill("Cidophage 500mg");
        }
      }
    }, 1500);

    // 7. Cost Comparison
    await snap("/medications/cost-comparison", "07_cost_comparison.png", null, 2000);

    // 8. Schedules
    await snap("/schedules", "08_schedules.png", null, 1500);

    // 9. Timeline
    await snap("/timeline", "09_timeline.png", null, 1500);

    // 10. Dose History
    await snap("/dose-history", "10_dose_history.png", null, 1500);

    // 11. Lab Reports List
    await snap("/lab-reports", "11_lab_reports.png", null, 1500);

    // 12. Lab Report Upload Dropzone
    await snap("/lab-reports/upload", "12_lab_upload.png", null, 1500);

    // 13. Lab Report Extraction & Review with Grounded Assistant
    await snap("/lab-reports/upload", "13_lab_report_detail.png", async (p) => {
      const sampleBtn = p.getByRole("button", { name: /نموذج تقرير طبي|Sample/i });
      if (await sampleBtn.count() > 0) {
        await sampleBtn.first().click();
        await p.waitForTimeout(600);
        const extractBtn = p.getByRole("button", { name: /تحليل واستخراج|Extract/i });
        if (await extractBtn.count() > 0) {
          await extractBtn.first().click();
        }
      }
    }, 3000);

    // 14. Lab Results (Biomarkers)
    await snap("/lab-results", "14_lab_results.png", null, 2000);

    // 15. Lab Results Trends
    await snap("/lab-results/trends", "15_lab_trends.png", null, 2500);

    // 16. Caregivers Management
    await snap("/caregivers", "16_caregivers.png", null, 1500);

    // 17. Accept Caregiver Invitation
    await snap("/caregivers/accept", "17_caregivers_accept.png", null, 1500);

    // 18. Caregiver Dashboard View
    await page.addInitScript(() => {
      localStorage.setItem("smart_med_demo_user", "CAREGIVER");
      localStorage.setItem("smartmed_language", "ar");
    });
    await snap("/dashboard", "18_caregiver_dashboard.png", null, 2000);

    // 19. Admin CMS
    await page.addInitScript(() => {
      localStorage.setItem("smart_med_demo_user", "PATIENT");
      // Provide admin profile override in localStorage
      const base = {
        uid: "demo_admin",
        email: "admin@example.com",
        displayName: "مدير النظام الطبي",
        role: "ADMIN",
        accountStatus: "ACTIVE",
        timeZone: "UTC",
        createdAt: "2026-01-01T00:00:00Z",
        updatedAt: "2026-01-01T00:00:00Z",
      };
      localStorage.setItem("smart_med_demo_profile_override", JSON.stringify(base));
    });
    await snap("/admin", "19_admin.png", null, 2000);

    // 20. Notification Settings
    await snap("/settings/notifications", "20_settings_notifications.png", null, 1500);

    // 21. Privacy Settings (JSON Export & Erasure)
    await snap("/settings/privacy", "21_settings_privacy.png", null, 1500);

    console.log("All screenshots captured successfully!");
  } finally {
    await browser.close();
  }
}

capture().catch((err) => {
  console.error("Screenshot capture failed:", err);
  process.exit(1);
});
