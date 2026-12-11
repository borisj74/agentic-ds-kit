/**
 * AutonomyDial after the track polish: a scale of named stops (words only, ends named at the track),
 * the chosen stop's promise on the card, and one meta line for Default, Saved, Saving… or the lock
 * reason. SSR render through the CSS stub. Runs against the built kit (dist): build first
 * (npm run build -w agentic-ds-kit).
 */
import assert from "node:assert/strict";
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

let React;
let renderToStaticMarkup;
let AutonomyDial;
let AUTONOMY_STOPS;

before(async () => {
  React = await import("react");
  ({ renderToStaticMarkup } = await import("react-dom/server"));
  ({ AutonomyDial, AUTONOMY_STOPS } = await import("../dist/ui/AutonomyDial/AutonomyDial.js"));
});

function render(props = {}) {
  return renderToStaticMarkup(React.createElement(AutonomyDial, props));
}

/** The meta line's text, tags stripped. */
function meta(html) {
  const match = html.match(/<p class="_meta_[^"]*">([\s\S]*?)<\/p>/);
  return match ? match[1].replace(/<[^>]+>/g, "") : null;
}

describe("AutonomyDial", () => {
  test("four stops as radios in one radiogroup, words only", () => {
    const html = render();
    assert.equal((html.match(/role="radio"/g) ?? []).length, 4);
    assert.match(html, /role="radiogroup"/);
    for (const stop of AUTONOMY_STOPS) assert.ok(html.includes(`>${stop.label}<`), stop.label);
    const group = html.slice(html.indexOf('role="radiogroup"'), html.indexOf('class="_promise_'));
    assert.doesNotMatch(group, /<svg/, "no stop icons in the track");
  });

  test("the stop icons stay in AUTONOMY_STOPS as data", () => {
    assert.ok(AUTONOMY_STOPS.every((stop) => typeof stop.icon === "string"));
  });

  test("ends are named once each and hidden from assistive tech", () => {
    const html = render();
    assert.match(html, /aria-hidden="true">More oversight</);
    assert.match(html, /aria-hidden="true">More autonomy</);
    assert.equal((html.match(/More oversight/g) ?? []).length, 1);
  });

  test("appliesTo shows as is, without a prefix", () => {
    const html = render({ appliesTo: "Research agent · acme/ledger" });
    assert.match(html, />Research agent · acme\/ledger</);
    assert.doesNotMatch(html, /Applies to/);
  });

  test("the promise describes the radiogroup and is a polite live region", () => {
    const html = render({ value: "tell" });
    const id = html.match(/role="radiogroup"[^>]*aria-describedby="([^"]+)"/)?.[1] ?? html.match(/aria-describedby="([^"]+)"[^>]*role="radiogroup"/)?.[1];
    assert.ok(id, "radiogroup has aria-describedby");
    assert.match(html, new RegExp(`id="${id}" class="_promise_[^"]*" aria-live="polite"`));
    assert.ok(html.includes(AUTONOMY_STOPS[2].description));
  });

  test("the stop's name is not repeated and there is no Badge", () => {
    const html = render({ value: "risk" });
    assert.equal((html.match(/Ask on high risk/g) ?? []).length, 1);
    assert.doesNotMatch(html, /data-nistha="badge"|>default</);
  });

  test("Default joins Saved on the meta line, only on the default stop", () => {
    assert.equal(meta(render({ value: "risk", savedAt: "14:01" })), "Default·Saved 14:01");
    assert.equal(meta(render({ value: "risk" })), "Default");
    assert.equal(meta(render({ value: "tell", savedAt: "14:01" })), "Saved 14:01");
    assert.equal(meta(render({ value: "tell" })), null);
  });

  test("saving shows a spinner and Saving… on the meta line", () => {
    const html = render({ value: "tell", saving: true, savedAt: "14:01" });
    assert.equal(meta(html), "Saving…");
    assert.match(html.slice(html.indexOf('class="_meta_')), /<svg[^>]*class="[^"]*_spin_/);
  });

  test("locked: the track is disabled and the reason takes the meta line", () => {
    const html = render({ value: "ask", disabled: true, disabledReason: "Set by workspace policy" });
    assert.equal(meta(html), "Set by workspace policy");
    assert.equal((html.match(/role="radio"[^>]*disabled|disabled=""[^>]*role="radio"/g) ?? []).length, 4);
  });

  test("no primary Button: the dial saves on change", () => {
    assert.doesNotMatch(render(), /<button[^>]*data-appearance="solid"/);
  });

  test("surface: card by default, flush adds the flush class and keeps the same parts", () => {
    const card = render();
    assert.doesNotMatch(card, /class="[^"]*_flush_/);
    const flush = render({ surface: "flush", label: "Check-in level" });
    assert.match(flush, /<section[^>]*class="[^"]*_flush_/);
    assert.equal((flush.match(/role="radio"/g) ?? []).length, 4);
    assert.ok(flush.includes(">Check-in level<"));
  });
});

describe("AutonomyDial layout=compact", () => {
  test("drops the visible label, ends and meta; keeps the name and the description", () => {
    const html = render({ layout: "compact", appliesTo: "Backend agent · acme/api", savedAt: "14:01" });
    assert.ok(!html.includes("More oversight"));
    assert.ok(!html.includes("More autonomy"));
    assert.ok(!html.includes("Backend agent · acme/api"));
    assert.ok(!html.includes("Saved 14:01"));
    assert.ok(!html.includes(">Default<"));
    assert.match(html, /<section[^>]*aria-labelledby="([^"]+)"[^>]*><h3 id="\1"[^>]*>Autonomy<\/h3>/);
    assert.ok(html.includes(AUTONOMY_STOPS[1].description));
  });

  test("only the active stop carries an icon", () => {
    const html = render({ layout: "compact", value: "tell" });
    assert.equal((html.match(/<svg/g) ?? []).length, 1);
    const def = render({ value: "tell" });
    assert.ok(def.includes("More oversight"));
  });
});
