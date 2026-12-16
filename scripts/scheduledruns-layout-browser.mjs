/**
 * ScheduledRuns rows never move when the Switch toggles: row height, the leading slot and status icon cell,
 * every status icon's centre (pause, spinner, check, cross), the name and second line (x, y and width), the
 * meta slot and the Switch stay put through idle → running → done/failed → paused, at 1440 and 390 wide. Only the crossfade
 * changes. The old and new status icons share one cell while they swap.
 * Requires the docs app at SCHEDULED_RUNS_URL (default http://127.0.0.1:43123).
 *
 *   npx --yes playwright install chromium
 *   node scripts/scheduledruns-layout-browser.mjs
 */
import { chromium } from "playwright";

const base = process.env.SCHEDULED_RUNS_URL ?? "http://127.0.0.1:43123";
const VIEWPORTS = [
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
];

/** Runs in the page: toggles a row's Switch and samples its boxes every frame for `ms`. */
async function sample(page, name, ms) {
  return page.evaluate(
    async ({ name, ms }) => {
      const row = () =>
        [...document.querySelectorAll("[role=listitem]")].find((r) => r.getAttribute("aria-label")?.startsWith(`${name},`));
      const box = (el) => {
        const b = el.getBoundingClientRect();
        return { x: Math.round(b.x * 10) / 10, y: Math.round(b.y * 10) / 10, w: Math.round(b.width * 10) / 10, h: Math.round(b.height * 10) / 10 };
      };
      const read = () => {
        const r = row();
        const lead = r.querySelector("[class*=_leading_]");
        const cell = lead.firstElementChild;
        return {
          row: box(r),
          cell: box(cell),
          layers: [...cell.children].filter((c) => c.getAttribute("aria-live") === null).map(box),
          lead: box(lead),
          icons: [...cell.querySelectorAll("svg")].map(box),
          second: box(r.querySelector("[class*=_secondary_]")),
          name: box(r.querySelector("[class*=_primary_]")),
          meta: box(r.querySelector("[class*=_metaSlot_]")),
          sw: box(r.querySelector("[role=switch]")),
          label: r.getAttribute("aria-label"),
        };
      };
      const frames = [read()];
      row().querySelector("[role=switch]").click();
      const end = performance.now() + ms;
      while (performance.now() < end) {
        await new Promise((resolve) => requestAnimationFrame(resolve));
        frames.push(read());
      }
      return frames;
    },
    { name, ms },
  );
}

function check(frames, what) {
  const first = frames[0];
  const same = (a, b) => a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h;
  for (const [i, f] of frames.entries()) {
    if (f.row.h !== first.row.h) throw new Error(`${what}: row height ${first.row.h} → ${f.row.h} at frame ${i} (${f.label})`);
    // Row height, the icon cell, the name column (width included), the meta slot and the Switch never change.
    for (const key of ["row", "lead", "cell", "name", "second", "meta", "sw"]) {
      if (!same(f[key], first[key])) throw new Error(`${what}: ${key} moved at frame ${i} (${f.label}): ${JSON.stringify(first[key])} → ${JSON.stringify(f[key])}`);
    }
    // Every status icon (check, cross, pause, spinner, skipped) is centred on the same point of its cell,
    // whatever its own box; a spinning icon's box grows while it turns, its centre does not move.
    const cx = f.cell.x + f.cell.w / 2;
    const cy = f.cell.y + f.cell.h / 2;
    for (const icon of f.icons) {
      if (Math.abs(icon.x + icon.w / 2 - cx) > 0.5 || Math.abs(icon.y + icon.h / 2 - cy) > 0.5) {
        throw new Error(`${what}: a status icon is off centre at frame ${i} (${f.label}): ${JSON.stringify(icon)} in ${JSON.stringify(f.cell)}`);
      }
    }
    for (const layer of f.layers) {
      if (layer.x !== f.cell.x || layer.y !== f.cell.y) throw new Error(`${what}: an icon layer sits outside its cell at frame ${i}`);
    }
  }
  const labels = [...new Set(frames.map((f) => f.label.split(", ").slice(2).join(", ")))];
  console.log(`ok  ${what}: ${frames.length} frames, row ${first.row.h}px; ${labels.join(" → ")}`);
}

/** Holds the mouse down on a row's Switch and checks the icon cell, name and meta stay where they rest. */
async function checkPress(page, name, what) {
  const row = page.locator(`[role=listitem][aria-label^="${name},"]`);
  const read = () =>
    row.evaluate((r) => {
      const at = (s) => {
        const b = r.querySelector(s).getBoundingClientRect();
        return [Math.round(b.x * 10) / 10, Math.round(b.y * 10) / 10];
      };
      return { cell: at("[class*=_leading_] > *"), name: at("[class*=_primary_]"), meta: at("[class*=_metaSlot_]") };
    });
  const sw = await page.getByRole("switch", { name: `${name} on schedule` }).boundingBox();
  const rest = await read();
  await page.mouse.move(sw.x + sw.width / 2, sw.y + sw.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(250);
  const pressed = await read();
  await page.mouse.up();
  await page.waitForTimeout(800);
  if (JSON.stringify(pressed) !== JSON.stringify(rest)) throw new Error(`${what}: moved while pressed: ${JSON.stringify(rest)} → ${JSON.stringify(pressed)}`);
  console.log(`ok  ${what}: held 250 ms, nothing moved`);
}

const browser = await chromium.launch({ headless: true });
try {
  for (const viewport of VIEWPORTS) {
    const page = await browser.newPage({ viewport });
    await page.goto(`${base}/components/scheduledruns`, { waitUntil: "networkidle" });
    await page.getByRole("switch", { name: "Lead scoring on schedule" }).waitFor();
    await page.getByRole("switch", { name: "Lead scoring on schedule" }).scrollIntoViewIfNeeded();
    // Lead scoring starts paused: on runs and fails, then off pauses again.
    check(await sample(page, "Lead scoring", 4000), `${viewport.width} Lead scoring on`);
    check(await sample(page, "Lead scoring", 800), `${viewport.width} Lead scoring off`);
    // A real mouse press held on the Switch: the row must not sink (no press scale), so nothing moves.
    await checkPress(page, "Backup check", `${viewport.width} Backup check press`);
    // Daily digest: off pauses, on runs and finishes done; off again while running stops it.
    check(await sample(page, "Daily digest", 800), `${viewport.width} Daily digest off`);
    check(await sample(page, "Daily digest", 4000), `${viewport.width} Daily digest on`);
    await page.close();
  }
} finally {
  await browser.close();
}
