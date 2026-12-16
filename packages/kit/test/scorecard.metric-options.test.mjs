/**
 * Scorecard metric-card options: icon, trend badge (Delta soft), area sparkline and trend tone.
 * The delta and a trend-toned sparkline share one tone, so they never disagree.
 * Runs against the built kit (dist): build first (npm run build -w agentic-ds-kit).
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
let Scorecard;
let scorecardTrendTone;
let Delta;
let resolveDeltaTone;

before(async () => {
  React = await import("react");
  ({ renderToStaticMarkup } = await import("react-dom/server"));
  ({ Scorecard, scorecardTrendTone } = await import("../dist/ui/Scorecard/Scorecard.js"));
  ({ Delta, resolveDeltaTone } = await import("../dist/ui/Delta/Delta.js"));
});

const h = (type, props) => renderToStaticMarkup(React.createElement(type, props));
const data = [10, 12, 11, 14, 13];
const base = { label: "Revenue", value: "$48.2k", delta: "+12.4%", sparkline: data };

/** Class names on the first element whose class list contains `needle`. */
/** CSS module classes are hashed (`_soft_ab12c_50`), so match the name between underscores. */
const cls = (name) => new RegExp(`_${name}_`);

const classesWith = (html, needle) => {
  const match = [...html.matchAll(/class="([^"]*)"/g)].map((m) => m[1]).find((c) => c.includes(needle));
  return match ?? "";
};

describe("resolveDeltaTone", () => {
  test("follows direction, goodWhen and tone", () => {
    assert.equal(resolveDeltaTone("up", undefined, undefined), "success");
    assert.equal(resolveDeltaTone("down", undefined, undefined), "danger");
    assert.equal(resolveDeltaTone("flat", undefined, undefined), "neutral");
    assert.equal(resolveDeltaTone("up", undefined, "down"), "danger");
    assert.equal(resolveDeltaTone("down", undefined, "down"), "neutral");
    assert.equal(resolveDeltaTone("down", "warning", undefined), "warning");
  });
});

describe("scorecardTrendTone", () => {
  test("down is danger, up is success, flat and neutral are neutral", () => {
    assert.equal(scorecardTrendTone({ trend: "down" }), "danger");
    assert.equal(scorecardTrendTone({ trend: "up" }), "success");
    assert.equal(scorecardTrendTone({ trend: "flat" }), "neutral");
    assert.equal(scorecardTrendTone({}), "neutral");
  });

  test("goodWhen down: a rise is Worse (danger), a fall is Better (neutral)", () => {
    assert.equal(scorecardTrendTone({ trend: "up", goodWhen: "down" }), "danger");
    assert.equal(scorecardTrendTone({ trend: "down", goodWhen: "down" }), "neutral");
  });

  test("deltaTone overrides, including a neutral-trend status", () => {
    assert.equal(scorecardTrendTone({ trend: "up", deltaTone: "danger" }), "danger");
    assert.equal(scorecardTrendTone({ trend: "neutral", deltaTone: "warning" }), "warning");
  });
});

describe("Delta appearance soft", () => {
  test("plain is the default; soft adds the soft class and keeps the arrow and sign", () => {
    const plain = h(Delta, { value: "+1", direction: "up" });
    const soft = h(Delta, { value: "+1", direction: "up", appearance: "soft" });
    assert.doesNotMatch(classesWith(plain, "delta"), cls("soft"));
    assert.match(classesWith(soft, "delta"), cls("soft"));
    assert.match(soft, /\+1/);
    assert.match(soft, /<svg/);
  });
});

describe("Scorecard trend badge and trend sparkline agree", () => {
  for (const [props, tone, spark] of [
    [{ trend: "down" }, "danger", "sparkDanger"],
    [{ trend: "up" }, "success", "sparkSuccess"],
    [{ trend: "flat" }, "neutral", "sparkNeutral"],
    [{ trend: "up", goodWhen: "down" }, "danger", "sparkDanger"],
    [{ trend: "up", deltaTone: "warning" }, "warning", "sparkWarning"],
  ]) {
    test(`${JSON.stringify(props)} draws ${tone} on both`, () => {
      const html = h(Scorecard, {
        ...base,
        ...props,
        deltaAppearance: "badge",
        sparklineVariant: "area",
        sparklineTone: "trend",
      });
      const delta = classesWith(html, "_soft_");
      assert.match(delta, cls(tone));
      assert.match(classesWith(html, "sparkline"), cls(spark));
    });
  }
});

describe("Scorecard defaults are unchanged", () => {
  test("no icon, inline delta, chart-toned plain line with no fill", () => {
    const html = h(Scorecard, { ...base, trend: "down" });
    assert.doesNotMatch(html, /leadIcon/);
    assert.doesNotMatch(classesWith(html, "delta"), cls("soft"));
    assert.doesNotMatch(html, /<polygon/);
    assert.doesNotMatch(classesWith(html, "sparkline"), /spark(Danger|Success|Neutral|Warning)/);
  });
});

describe("Scorecard area and icon", () => {
  test("area draws a filled polygon under the line", () => {
    const html = h(Scorecard, { ...base, sparklineVariant: "area" });
    assert.match(html, /<polygon/);
    assert.match(html, /<polyline/);
    assert.match(classesWith(html, "sparkline"), /sparkArea/);
  });

  test("icon is aria-hidden; tinted adds the tile", () => {
    const plain = h(Scorecard, { ...base, icon: "CreditCard" });
    const tinted = h(Scorecard, { ...base, icon: "CreditCard", iconAppearance: "tinted" });
    assert.match(plain, /class="_leadIcon_[^"]*" aria-hidden="true"/);
    assert.doesNotMatch(classesWith(plain, "leadIcon"), /leadIconTinted/);
    assert.match(classesWith(tinted, "leadIcon"), /leadIconTinted/);
  });

  test("status delta as a badge takes the soft fill", () => {
    const html = h(Scorecard, { label: "Urgent", value: "3", delta: "3 urgent", deltaTone: "warning", deltaAppearance: "badge" });
    assert.match(classesWith(html, "deltaSoft"), /soft_warning/);
  });
});
