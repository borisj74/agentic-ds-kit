/**
 * RunCost: tick position, the four states and their actions, the Meter's name, no untranslated live
 * region, reduced motion, the logic and the contract. Server-rendered against the built kit (dist),
 * so the first render is what these check.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { register } from "node:module";
import { before, describe, test } from "node:test";

register(
  "data:text/javascript," +
    encodeURIComponent(`
export async function load(url, context, next) {
  if (url.endsWith(".css")) return { format: "module", source: "", shortCircuit: true };
  return next(url, context);
}`),
);

let h;
let render;
let RunCost;
let logic;

before(async () => {
  const React = await import("react");
  h = React.createElement;
  ({ renderToStaticMarkup: render } = await import("react-dom/server"));
  ({ RunCost } = await import("../dist/ui/RunCost/RunCost.js"));
  logic = await import("../dist/ui/RunCost/runCost.logic.js");
});

const kitRoot = new URL("..", import.meta.url);
const css = readFileSync(new URL("ui/RunCost/RunCost.module.css", kitRoot), "utf8");
const source = readFileSync(new URL("ui/RunCost/RunCost.tsx", kitRoot), "utf8");
const contract = JSON.parse(readFileSync(new URL("contracts/runcost.json", kitRoot), "utf8"));

const buttons = (html) => [...html.matchAll(/<button[^>]*>(.*?)<\/button>/g)].map((m) => m[1].replace(/<[^>]+>/g, ""));

describe("RunCost: tick", () => {
  test("sits at pauseAt% of the track (default 80)", () => {
    assert.match(render(h(RunCost, { spent: 2, cap: 10 })), /data-tick="80"[^>]*|inset-inline-start:80%/);
    const html = render(h(RunCost, { spent: 2, cap: 10, pauseAt: 60 }));
    assert.match(html, /inset-inline-start:60%/);
    assert.match(html, /data-tick="60"/);
  });

  test("raising the cap keeps the tick and shrinks the fill share", () => {
    const before = render(h(RunCost, { spent: 8, cap: 10, status: "paused" }));
    const after = render(h(RunCost, { spent: 8, cap: 20, status: "paused" }));
    assert.match(before, /inset-inline-start:80%/);
    assert.match(after, /inset-inline-start:80%/);
    assert.match(before, /aria-valuenow="80"/);
    assert.match(after, /aria-valuenow="40"/);
  });

  test("the tick is hidden from screen readers; the Meter name says where it pauses", () => {
    const html = render(h(RunCost, { spent: 4.2, cap: 10, currency: "USD" }));
    assert.match(html, /aria-label="Run cost: \$4\.20 of \$10\.00\. Pauses at 80%"/);
    assert.match(html, /<span[^>]*data-tick="80"[^>]*aria-hidden="true"|<span[^>]*aria-hidden="true"[^>]*data-tick="80"/);
  });

  test("clamps the tick and the share", () => {
    assert.equal(logic.tickPercent(140), 100);
    assert.equal(logic.tickPercent(-5), 0);
    assert.equal(logic.tickPercent(Number.NaN), 80);
    assert.equal(logic.sharePercent(12, 10), 100);
    assert.equal(logic.sharePercent(5, 0), 100);
    assert.equal(logic.sharePercent(2.5, 10), 25);
  });

  test("one pulse per crossing, only from under the tick to at or past it", () => {
    assert.equal(logic.crossedTick(70, 80, 80), true);
    assert.equal(logic.crossedTick(79, 95, 80), true);
    assert.equal(logic.crossedTick(80, 85, 80), false);
    assert.equal(logic.crossedTick(60, 70, 80), false);
    assert.equal(logic.crossedTick(90, 40, 80), false, "raising the cap moves the fill back without a pulse");
  });

  test("first load never pulses", () => {
    assert.doesNotMatch(render(h(RunCost, { spent: 9, cap: 10, status: "paused" })), /data-pulse/);
  });
});

describe("RunCost: states", () => {
  const all = { onRaiseCap() {}, onPause() {}, onResume() {} };

  test("running: the running label shimmers, Pause only", () => {
    const html = render(h(RunCost, { spent: 3, cap: 10, ...all }));
    assert.match(html, /data-status="running"/);
    assert.match(html, /Running…/);
    assert.deepEqual(buttons(html), ["Pause"]);
    assert.doesNotMatch(html, /Near cap|Raise cap/);
  });

  test("near-cap: the word and a warning icon, warning fill, Pause and Raise cap", () => {
    const html = render(h(RunCost, { spent: 7.4, cap: 10, status: "near-cap", ...all }));
    assert.match(html, /data-status="near-cap"><svg[^>]*aria-hidden="true"[^>]*>.*?<\/svg>Near cap/);
    assert.match(html, /class="[^"]*warn/);
    assert.deepEqual(buttons(html), ["Pause", "Raise cap"]);
  });

  test("paused: the paused label, a muted line, Resume and Raise cap", () => {
    const html = render(h(RunCost, { spent: 8, cap: 10, status: "paused", ...all }));
    assert.match(html, /data-status="paused"><svg[^>]*>.*?<\/svg>Paused/);
    assert.match(html, /<p[^>]*>Paused at cap<\/p>/);
    assert.deepEqual(buttons(html), ["Resume", "Raise cap"]);
  });

  test("paused below the tick (a manual pause): no at-cap line, Paused said once", () => {
    const html = render(h(RunCost, { spent: 3, cap: 10, status: "paused", ...all }));
    assert.doesNotMatch(html, /Paused at cap/);
    assert.equal(logic.pausedAtCap("paused", 30, 80), false);
    assert.equal(logic.pausedAtCap("paused", 80, 80), true);
    assert.equal(logic.pausedAtCap("near-cap", 90, 80), false);
  });

  test("credits: both amounts share one format", () => {
    const html = render(h(RunCost, { spent: 3.1, cap: 10 }));
    assert.match(html, /\/ 10\.0 credits/);
    assert.match(html, /aria-label="Run cost: 3\.1 of 10\.0 credits\. Pauses at 80%"/);
  });

  test("done: the done label, the final total and no actions", () => {
    const html = render(h(RunCost, { spent: 12.6, cap: 20, currency: "USD", status: "done", ...all }));
    assert.match(html, /data-status="done"><svg[^>]*>.*?<\/svg>Done/);
    assert.match(html, /\$12\.60/);
    assert.deepEqual(buttons(html), []);
    assert.doesNotMatch(html, /<footer/);
  });

  test("actions show only with their callbacks", () => {
    assert.doesNotMatch(render(h(RunCost, { spent: 8, cap: 10, status: "paused" })), /<footer/);
  });

  test("Raise cap is outline neutral; Pause and Resume are ghost neutral; no solid primary", () => {
    assert.match(source, /appearance="outline" mode="neutral" iconStart="CirclePlus"[^>]*>\s*\{RAISE_CAP\}/);
    assert.match(source, /appearance="ghost" mode="neutral" iconStart="Pause"/);
    assert.match(source, /appearance="ghost" mode="neutral" iconStart="Play"/);
    assert.doesNotMatch(source, /appearance="solid"/);
  });

  test("unit when there is no currency", () => {
    const html = render(h(RunCost, { spent: 420, cap: 1000, unit: "credits" }));
    assert.match(html, /\/ 1,000 credits/);
    assert.match(html, /aria-label="Run cost: 420 of 1,000 credits\. Pauses at 80%"/);
  });
});

describe("RunCost: announcements", () => {
  test("one polite live region, empty on first load in every state", () => {
    for (const status of ["running", "near-cap", "paused", "done"]) {
      const html = render(h(RunCost, { spent: 8, cap: 10, status, onRaiseCap() {} }));
      assert.equal((html.match(/role="status"/g) ?? []).length, 1, status);
      assert.match(html, /<span class="[^"]*" role="status"><\/span>/, `${status}: silent on first load`);
    }
  });

  test("announces only near cap, paused and a higher cap; spend alone never", () => {
    const at = (status, cap = 10) => ({ status, cap });
    assert.deepEqual(logic.announcementFor(at("running"), at("near-cap")), { kind: "near-cap" });
    assert.deepEqual(logic.announcementFor(at("near-cap"), at("paused")), { kind: "paused" });
    assert.deepEqual(logic.announcementFor(at("paused"), at("paused", 20)), { kind: "cap-raised", cap: 20 });
    assert.equal(logic.announcementFor(at("running"), at("running")), null);
    assert.equal(logic.announcementFor(at("paused"), at("running")), null);
    assert.equal(logic.announcementFor(at("near-cap"), at("done")), null);
    assert.equal(logic.announcementFor(at("paused", 20), at("paused", 10)), null, "a lower cap is not a raise");
  });

  test("the figures (NumberTransition's live region) are hidden; the Meter name carries spent / cap", () => {
    assert.match(render(h(RunCost, { spent: 3, cap: 10 })), /<p class="[^"]*" aria-hidden="true"><span[^>]*aria-live="polite"/);
  });

  test("state words and announcements come from KitLabels", () => {
    for (const key of ["running", "paused", "runDone", "runNearCap", "runPausedAtCap", "runCapRaised", "runPausesAt"]) {
      assert.match(source, new RegExp(`labels\\.${key}`), key);
    }
    assert.doesNotMatch(source, /"Near cap"|"Paused at cap"|Pauses at \$\{/);
  });
});

describe("RunCost: motion", () => {
  test("reduced motion: no tick slide and no pulse", () => {
    const reduced = css.slice(css.indexOf("@media (prefers-reduced-motion: reduce)"));
    assert.ok(reduced.length > 0);
    assert.match(reduced, /\.tickSlot\s*\{\s*transition: none;/);
    assert.match(reduced, /\.pulse\s*\{\s*display: none;\s*animation: none;/);
  });

  test("motion uses tokens only; the pulse plays once", () => {
    assert.match(css, /transition: inset-inline-start var\(--motion-enter-duration\) var\(--motion-enter-easing\)/);
    assert.match(css, /animation: run-cost-pulse calc\(var\(--motion-highlight-duration\) \* 2\) var\(--motion-highlight-easing\) 1;/);
    assert.doesNotMatch(css, /#[0-9a-f]{3,8}\b|rgb\(|hsl\(|--color-/i);
    assert.match(css, /--run-cost-pulse-scale: 2\.5;/);
    assert.match(css, /transform: scale\(var\(--run-cost-pulse-scale\)\);/);
  });
});

describe("RunCost: contract", () => {
  test("props are the approved list", () => {
    assert.deepEqual(Object.keys(contract.props), ["spent", "cap", "pauseAt", "unit", "currency", "status", "onRaiseCap", "onPause", "onResume"]);
    assert.deepEqual(contract.props.status.values, ["running", "near-cap", "paused", "done"]);
    assert.equal(contract.props.pauseAt.default, 80);
    assert.equal(contract.props.unit.default, "credits");
  });

  test("formats amounts", () => {
    assert.equal(logic.formatAmount(4.2, "USD"), "$4.20");
    assert.equal(logic.formatAmount(1234.5), "1,234.5");
    assert.equal(logic.formatAmount(3, "NOPE"), "3");
    assert.equal(logic.amountsText(4.2, 10, "credits"), "4.2 of 10.0 credits");
    assert.equal(logic.amountsText(420, 1000, "credits"), "420 of 1,000 credits");
    assert.equal(logic.sharedDecimals(3.1, 10), 1);
    assert.equal(logic.sharedDecimals(3.35, 10), 2);
    assert.equal(logic.sharedDecimals(8, 20), 0);
  });
});
