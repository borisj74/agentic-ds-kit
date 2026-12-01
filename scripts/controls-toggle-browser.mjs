/**
 * The Controls toggle on component pages shows only where the side panel collapses (860px and
 * below) and never covers the theme label. Run against a production build: dev loads CSS in
 * another order and can hide a regression.
 *
 *   npm run build && npm run start
 *   npx --yes playwright install chromium
 *   node scripts/controls-toggle-browser.mjs
 *
 * CONTROLS_TOGGLE_URL overrides the base URL; CONTROLS_TOGGLE_PAGES the comma-separated slugs.
 */
import { chromium } from "playwright";

const base = process.env.CONTROLS_TOGGLE_URL ?? "http://127.0.0.1:43123";
const slugs = (process.env.CONTROLS_TOGGLE_PAGES ?? "experimentcard,button,select").split(",");
// A custom theme (Custom · r8 · Soft), as in the bug report.
const theme = "preset=custom&brand=e11d48&accent=none&neutral=neutral&step=600&density=default&shadow=subtle&shade=100&blur=100&tint=neutral&font=geist&display=geist&weight=600&mode=light&radius=8&pill=0";
const widths = [
  { width: 1440, shown: false },
  { width: 1024, shown: false },
  { width: 768, shown: true },
  { width: 390, shown: true },
];

const browser = await chromium.launch({ headless: true });
const failures = [];

try {
  for (const { width, shown } of widths) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    for (const slug of slugs) {
      // The theme in the query string applies on any page, so the Stage shows its theme label.
      await page.goto(`${base}/components/${slug}?${theme}`, { waitUntil: "networkidle" });
      // Not getByRole: it skips hidden nodes, and hidden is the state checked on wide screens.
      const toggle = page.locator('button[aria-label="Show controls"]');
      await toggle.waitFor({ state: "attached" });
      const result = await toggle.evaluate((element) => {
        const box = element.getBoundingClientRect();
        const label = [...document.querySelectorAll("p")].find((node) => /\br\d+ · /.test(node.textContent ?? ""));
        const labelBox = label?.getBoundingClientRect();
        const overlaps = Boolean(
          labelBox && box.width > 0 &&
            box.left < labelBox.right && labelBox.left < box.right &&
            box.top < labelBox.bottom && labelBox.top < box.bottom,
        );
        return { display: getComputedStyle(element).display, hasLabel: Boolean(label), overlaps };
      });
      const visible = result.display !== "none";
      const tag = `${slug} @ ${width}px`;
      if (visible !== shown) failures.push(`${tag}: toggle display is ${result.display}, expected ${shown ? "shown" : "none"}`);
      if (!result.hasLabel) failures.push(`${tag}: theme label missing, custom theme not applied`);
      if (result.overlaps) failures.push(`${tag}: toggle overlaps the theme label`);
      console.log(`${tag}: display ${result.display}, label ${result.hasLabel ? "shown" : "missing"}, overlap ${result.overlaps}`);
    }
    await page.close();
  }
} finally {
  await browser.close();
}

if (failures.length > 0) {
  throw new Error(`Controls toggle check failed:\n${failures.join("\n")}`);
}
