import fs from "fs";
import path from "path";

const rootPresentation = path.resolve("PRESENTATION.html");
const publicPresentation = path.resolve("public/presentation.html");

let html = fs.readFileSync(rootPresentation, "utf8");

// 1. Update screenshots path so they load when served under /
html = html.replace(/src="public\/manual-assets\/screenshots\//g, 'src="/manual-assets/screenshots/');

// 2. Add responsive iframe / viewport tweaks to CSS
const modalResponsiveCss = `
    /* Modal / iframe container responsive enhancements */
    @media (max-height: 860px) {
      .presentation-container {
        padding: 8px 16px;
      }
      .slide-header {
        padding: 12px 24px;
      }
      .slide-title {
        font-size: 19px;
      }
      .slide-body {
        gap: 16px;
        padding: 14px 24px;
      }
      .slide-desc {
        font-size: 14px;
        line-height: 1.6;
      }
      .feature-item {
        padding: 8px 12px;
        font-size: 13px;
      }
    }
    @media (max-width: 900px) {
      .slide-body {
        grid-template-columns: 1fr;
        overflow-y: auto;
      }
      .slide-visual {
        max-height: 250px;
      }
    }
`;

html = html.replace("/* Print Styles */", modalResponsiveCss + "\n    /* Print Styles */");

// 3. Add Escape notification to parent window for closing the modal
const escapeHandler = `
      if (e.key === 'Escape') {
        try {
          if (window.parent && window.parent !== window) {
            window.parent.postMessage({ type: 'SMARTMED_CLOSE_PRESENTATION' }, '*');
          }
        } catch (_) {}
      }
`;

html = html.replace(
  "document.addEventListener('keydown', (e) => {",
  "document.addEventListener('keydown', (e) => {" + escapeHandler
);

fs.writeFileSync(publicPresentation, html, "utf8");
console.log("Successfully generated public/presentation.html");
