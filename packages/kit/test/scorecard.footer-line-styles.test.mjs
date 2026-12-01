/**
 * Scorecard footer (Card's footer row), sparkline curve and marker, and the chart text summary.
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
}
`),
  import.meta.url,
);

let React;
let renderToStaticMarkup;
let Scorecard;
let Card;

before(async () => {
  React = await import("react");
  ({ renderToStaticMarkup } = await import("react-dom/server"));
  ({ Scorecard } = await import("../dist/ui/Scorecard/Scorecard.js"));
  ({ Card } = await import("../dist/ui/Card/Card.js"));
});

const h = (type, props, child) => renderToStaticMarkup(React.createElement(type, props, child));
const data = [10, 12, 11, 14, 13];
const base = { label: "Revenue", value: "$48.2k", delta: "+12.4%", trend: "up", sparkline: data };
const linkFooter = { type: "link", label: "View revenue report", href: "/reports/revenue" };
const actionFooter = {
  type: "action",
  iconAction: { icon: "Download", label: "Download revenue CSV", onClick: () => {} },
  action: { label: "Open report", onClick: () => {} },
};

/** Silence and count development warnings while `fn` runs. */
function warnings(fn) {
  const seen = [];
  const original = console.warn;
  console.warn = (msg) => seen.push(String(msg));
  try {
    fn();
  } finally {
    console.warn = original;
  }
  return seen;
}

describe("Scorecard defaults are unchanged", () => {
  test("no footer, a linear polyline, no marker, chart aria-hidden", () => {
    const html = h(Scorecard, base);
    assert.doesNotMatch(html, /<footer/);
    const spark = html.match(/<svg class="_sparkline_.*?<\/svg>/)[0];
    assert.match(spark, /<polyline/);
    assert.doesNotMatch(spark, /<path/);
    assert.doesNotMatch(html, /sparkMarker/);
    assert.match(html, /<svg[^>]*aria-hidden="true"/);
    assert.doesNotMatch(html, /role="img"/);
  });
});

describe("Scorecard footer", () => {
  test("link: a divider footer with a kit Link described by the card label", () => {
    const html = h(Scorecard, { ...base, footer: linkFooter });
    assert.match(html, /<footer class="[^"]*_footer_[^"]*_actionFooter_/);
    const labelId = html.match(/<span id="([^"]+)" class="_label_/)[1];
    const link = html.match(/<a [^>]*>/)[0];
    assert.match(link, /href="\/reports\/revenue"/);
    assert.match(link, new RegExp(`aria-describedby="${labelId}"`));
    assert.match(html, />View revenue report</);
  });

  test("action: IconButton named by its label on the left, outline sm Button on the right", () => {
    const html = h(Scorecard, { ...base, footer: actionFooter });
    assert.match(html, /aria-label="Download revenue CSV"/);
    assert.match(html, /Open report/);
    const footer = html.slice(html.indexOf("<footer"));
    // The icon action comes first; the Button sits in the right-aligned group.
    assert.ok(footer.indexOf("Download revenue CSV") < footer.indexOf("_footerActions_"));
    assert.ok(footer.indexOf("_footerActions_") < footer.indexOf("Open report"));
    assert.doesNotMatch(footer, /solid/);
  });

  test("never inside the onClick button, with a warning", () => {
    let html;
    const seen = warnings(() => {
      html = h(Scorecard, { ...base, hint: "vs last month", onClick: () => {}, footer: linkFooter });
    });
    assert.doesNotMatch(html, /<footer/);
    assert.doesNotMatch(html, /<a /);
    assert.ok(seen.some((m) => m.includes("footer is ignored with onClick")));
  });

  test("a vague link label warns", () => {
    const seen = warnings(() => h(Scorecard, { ...base, footer: { ...linkFooter, label: "View all" } }));
    assert.ok(seen.some((m) => m.includes("does not say where it goes")));
  });

  test("uses the same footer row as Card", () => {
    const card = h(Card, { title: "T", actions: [{ label: "View all" }] }, "Body");
    const cardFooter = card.match(/<footer class="([^"]+)"/)[1];
    const scoreFooter = h(Scorecard, { ...base, footer: linkFooter }).match(/<footer class="([^"]+)"/)[1];
    assert.ok(scoreFooter.startsWith(cardFooter));
  });
});

describe("Scorecard sparkline curve and marker", () => {
  test("smooth draws a curved path; area closes it to the floor", () => {
    const line = h(Scorecard, { ...base, sparklineCurve: "smooth" });
    assert.match(line, /<path d="M [^"]* C /);
    assert.doesNotMatch(line, /<polyline/);
    const area = h(Scorecard, { ...base, sparklineCurve: "smooth", sparklineVariant: "area" });
    assert.match(area, /class="_sparkFill_[^"]*" d="M [^"]* C [^"]* Z"/);
  });

  test("marker sits on the latest point, aria-hidden, in the trend tone", () => {
    const html = h(Scorecard, { ...base, trend: "down", sparklineMarker: true, sparklineTone: "trend" });
    const marker = html.match(/<span class="(_sparkMarker_[^"]*)" style="([^"]*)" aria-hidden="true">/);
    assert.ok(marker, "marker rendered");
    assert.match(marker[1], /_markerDanger_/);
    assert.match(marker[2], /left:100%/);
    // Chart tone: no tone class, the CSS default (--chart-1) applies.
    const chart = h(Scorecard, { ...base, sparklineMarker: true });
    assert.doesNotMatch(chart.match(/class="(_sparkMarker_[^"]*)"/)[1], /_marker(Danger|Success|Warning|Neutral)_/);
  });

  test("curve and marker are ignored on reference and expressive", () => {
    const html = h(Scorecard, { ...base, sparklineVariant: "reference", sparklineCurve: "smooth", sparklineMarker: true });
    assert.doesNotMatch(html, /sparkMarker/);
  });
});

describe("Scorecard chart summary", () => {
  test("plain and area: role img named by the summary", () => {
    const html = h(Scorecard, { ...base, sparklineSummary: "Revenue rose from $10k to $13k" });
    assert.match(html, /<svg[^>]*role="img"[^>]*aria-label="Revenue rose from \$10k to \$13k"/);
    assert.doesNotMatch(html.match(/<svg[^>]*>/)[0], /aria-hidden/);
  });

  test("expressive: the whole visual is one role img", () => {
    const html = h(Scorecard, { ...base, sparklineVariant: "expressive", sparklineSummary: "Up 30%" });
    assert.match(html, /role="img" aria-label="Up 30%"/);
  });

  test("a sparkline with no delta, hint or summary warns", () => {
    const seen = warnings(() => h(Scorecard, { label: "Users", value: "12k", sparkline: data }));
    assert.ok(seen.some((m) => m.includes("sparklineSummary")));
  });
});
