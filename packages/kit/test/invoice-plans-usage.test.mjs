/**
 * Invoice, plans and usage redesign: UsageMeter overage, InvoiceDocument estimate / period / onPay,
 * PricingPlans fit and its narrow TileGroup. Runs against the built kit (dist): build first.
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
let UsageMeter;
let InvoiceDocument;
let PricingPlans;

before(async () => {
  React = await import("react");
  ({ renderToStaticMarkup } = await import("react-dom/server"));
  ({ UsageMeter } = await import("../dist/ui/UsageMeter/UsageMeter.js"));
  ({ InvoiceDocument } = await import("../dist/ui/InvoiceDocument/InvoiceDocument.js"));
  ({ PricingPlans } = await import("../dist/ui/PricingPlans/PricingPlans.js"));
});

const h = (type, props) => renderToStaticMarkup(React.createElement(type, props));

describe("UsageMeter", () => {
  test("compact: one summary line, categories in a row, custom upgrade label, no Alert or figure", () => {
    const html = h(UsageMeter, {
      compact: true,
      title: "AI credits",
      used: 9300,
      limit: 10000,
      resetLabel: "resets 01 Dec",
      paceNote: "at this pace you run out on 28 Nov",
      categories: [{ id: "a", label: "Invoice drafting", value: 5100 }],
      upgradeLabel: "Upgrade to Business",
      onUpgrade: () => {},
    });
    assert.ok(html.includes("9,300 of 10,000 used · resets 01 Dec · at this pace you run out on 28 Nov"));
    assert.ok(html.includes("Upgrade to Business"));
    assert.ok(html.includes("<dt>Invoice drafting</dt><dd>5,100</dd>"));
    assert.ok(html.includes("Near limit"));
    assert.ok(!html.includes('role="alert"') && !html.includes("credits left"));
  });

  test("warns from 0.8 by default", () => {
    assert.ok(h(UsageMeter, { title: "AI credits", used: 8000, limit: 10000 }).includes("Near limit"));
    assert.ok(!h(UsageMeter, { title: "AI credits", used: 7900, limit: 10000 }).includes("Near limit"));
  });

  test("past the limit it says Over limit, how far, and the overage in words", () => {
    const html = h(UsageMeter, {
      title: "AI credits",
      used: 11240,
      limit: 10000,
      overage: { rateLabel: "$4.00 per 100 credits", amount: "$49.60" },
    });
    for (const text of ["Over limit", "1,240 credits over the limit", "$4.00 per 100 credits", "$49.60 overage so far"]) {
      assert.ok(html.includes(text), text);
    }
  });

  test("exactly at the limit still says Limit reached", () => {
    assert.ok(h(UsageMeter, { title: "AI credits", used: 10000, limit: 10000 }).includes("Limit reached"));
  });
});

const BASE = {
  number: "INV-1842",
  to: "Northwind Traders",
  issuedOn: "1 Nov 2026",
  lines: [{ id: "a", description: "Business plan", quantity: 18, unitPrice: "$39.00", amount: "$702.00" }],
  subtotal: "$702.00",
  total: "$842.40",
};

describe("InvoiceDocument", () => {
  test("estimate: badge word, Estimated total, period, and no pay or record action", () => {
    const html = h(InvoiceDocument, { ...BASE, status: "estimate", period: "1–30 Nov 2026", onPay() {}, onRecordPayment() {} });
    for (const text of ["Estimate", "Estimated total", "Period", "1–30 Nov 2026", "Issues on"]) assert.ok(html.includes(text), text);
    assert.ok(!html.includes("Pay $842.40") && !html.includes("Record payment"));
  });

  test("onPay is the primary named with the total and wins over onRecordPayment", () => {
    const html = h(InvoiceDocument, { ...BASE, status: "issued", onPay() {}, onRecordPayment() {} });
    assert.ok(html.includes("Pay $842.40"));
    assert.ok(!html.includes("Record payment"));
  });

  test("lines keep Qty × Unit as a hidden second line for the narrow layout", () => {
    assert.ok(h(InvoiceDocument, { ...BASE, status: "issued" }).includes("18 × $39.00"));
  });

  test("redline: changed lines say Removed / Added in words, earlier totals read was … now", () => {
    const html = h(InvoiceDocument, {
      ...BASE,
      status: "paid",
      lines: [
        { id: "a", description: "Extra seats", quantity: 3, unitPrice: "$24.00", amount: "$72.00", change: "removed" },
        { id: "b", description: "Extra seats · from 31 Oct", quantity: 1, unitPrice: "$24.00", amount: "$24.00", change: "added" },
      ],
      subtotal: "$604.00",
      subtotalBefore: "$652.00",
      tax: "$120.80",
      taxBefore: "$130.40",
      total: "$724.80",
      totalBefore: "$782.40",
    });
    for (const text of ["Removed: ", "Added: ", "<s class", "$652.00", "$130.40", "$782.40", "was ", ", now "]) assert.ok(html.includes(text), text);
    assert.ok(html.indexOf("$782.40") < html.indexOf("$724.80"), "earlier total reads first");
  });

  test("without change or *Before props nothing new renders", () => {
    const html = h(InvoiceDocument, { ...BASE, status: "issued" });
    for (const text of ["Removed", "Added", "<s class", "was "]) assert.ok(!html.includes(text), text);
  });
});

describe("PricingPlans", () => {
  const plans = [
    { id: "team", name: "Team", price: 24, features: ["3,000 credits"], fit: "Too small for 11,240" },
    { id: "business", name: "Business", price: 39, features: ["10,000 credits"], current: true },
    { id: "scale", name: "Scale", price: 59, features: ["25,000 credits"], fit: "Fits with 13,760 spare", recommended: true },
  ];
  const html = () => h(PricingPlans, { plans, interval: "month", onIntervalChange() {}, onSelect() {} });

  test("title is optional: with it an h3 names the section, without it there is no heading and no name", () => {
    const titled = h(PricingPlans, { plans, title: "Choose a plan", interval: "month", onIntervalChange() {}, onSelect() {} });
    const id = titled.match(/^<section[^>]*aria-labelledby="([^"]+)"/)[1];
    assert.match(titled, new RegExp(`<h3 id="${id}"[^>]*>Choose a plan</h3>`));
    assert.equal((titled.match(/<h4[ >]/g) ?? []).length, 3, "plan names are h4 under the h3 title");
    const bare = html();
    assert.doesNotMatch(bare, /<h4/);
    assert.equal((bare.match(/<h3[ >]/g) ?? []).length, 3, "no title: plan names are the h3s, no skipped level");
    assert.doesNotMatch(bare, /^<section[^>]*aria-labelledby=/);
    assert.match(bare, /role="radiogroup"[^>]*aria-label="Billing interval"/, "the interval switch stays");
  });

  test("fit lines render; only the recommended card is highlighted and Current plan is a neutral word", () => {
    const out = html();
    assert.ok(out.includes("Fits with 13,760 spare") && out.includes("Too small for 11,240"));
    assert.equal((out.match(/_planHighlight_/g) ?? []).length, 1);
    assert.match(out, /_neutral_\w+[^>]*>Current plan</);
  });

  test("before it is measured (server render) the cards show, with one solid primary", () => {
    const out = html();
    assert.doesNotMatch(out, /aria-label="Plans"[^>]*role="radiogroup"|role="radiogroup"[^>]*aria-label="Plans"/);
    const solid = (out.match(/<button[^>]*class="[^"]*_solid_\w+[^"]*_primary_\w+/g) ?? []).length;
    assert.equal(solid, 1);
  });
  test("the price is read as one phrase: plan, price, unit and billing; the visible unit and billing line are hidden", () => {
    const yearly = [{ id: "pro", name: "Pro", price: 29, yearlyPrice: 24, features: ["5 workspaces"] }];
    const out = h(PricingPlans, { plans: yearly, interval: "year", onIntervalChange() {}, onSelect() {} });
    assert.ok(out.includes("Pro: $24 per seat per month, billed yearly"));
    assert.match(out, /aria-hidden="true">\/ seat \/ month</);
    assert.match(out, /aria-hidden="true">Billed yearly</);
    // Savings are said once, by savingsLabel next to the switch, never on the card.
    assert.doesNotMatch(out, /save 17%/);
    const monthly = h(PricingPlans, { plans: yearly, interval: "month", onIntervalChange() {}, onSelect() {} });
    assert.ok(monthly.includes("Pro: $29 per seat per month, billed monthly"));
    assert.match(monthly, /aria-hidden="true">Billed monthly</);
  });

  test("recommendedLabel renames the info Badge; only the first recommended plan is highlighted", () => {
    const two = [
      { id: "a", name: "A", price: 10, features: ["x"], recommended: true },
      { id: "b", name: "B", price: 20, features: ["y"], recommended: true },
    ];
    const warn = console.warn;
    const warnings = [];
    console.warn = (message) => warnings.push(message);
    let out;
    try {
      out = h(PricingPlans, { plans: two, recommendedLabel: "Most popular", interval: "month", onIntervalChange() {}, onSelect() {} });
    } finally {
      console.warn = warn;
    }
    assert.equal((out.match(/_planHighlight_/g) ?? []).length, 1);
    assert.equal((out.match(/>Most popular</g) ?? []).length, 1);
    assert.match(out, /_info_\w+[^>]*>Most popular</);
    assert.doesNotMatch(out, />Recommended</);
    assert.equal((out.match(/<button[^>]*class="[^"]*_solid_\w+[^"]*_primary_\w+/g) ?? []).length, 1);
    assert.ok(warnings.some((message) => String(message).includes("only \"A\" is highlighted")));
  });

  test("plan icon is a bare, hidden 16 icon; featuresLead describes the features list", () => {
    const one = [{ id: "biz", name: "Business", icon: "Rocket", price: 39, featuresLead: "Everything in Starter, plus", features: ["SSO"] }];
    const out = h(PricingPlans, { plans: one, interval: "month", onIntervalChange() {}, onSelect() {} });
    assert.match(out, /<span class="[^"]*_icon_\w+[^"]*" aria-hidden="true"><svg[^>]*width="16"/);
    const lead = out.match(/<p id="([^"]+)" class="[^"]*_featuresLead_\w+[^"]*">Everything in Starter, plus<\/p>/);
    assert.ok(lead, "lead paragraph");
    assert.match(out, new RegExp(`<ul[^>]*aria-label="Business includes"[^>]*aria-describedby="${lead[1]}"`));
  });

  test("layout: stacked by default; wide puts each plan in a layout-split row with a two-column list", () => {
    const stacked = html();
    assert.doesNotMatch(stacked, /layout-split/);
    const wide = h(PricingPlans, { plans, layout: "wide", interval: "month", onIntervalChange() {}, onSelect() {} });
    assert.match(wide, /_gridWide_/);
    assert.equal((wide.match(/<li class="[^"]*layout-split--secondary/g) ?? []).length, plans.length);
    assert.equal((wide.match(/<ul class="[^"]*layout-split[" ]/g) ?? []).length, plans.length);
  });

  test("ledger: limits, then connects, then features; counts in mono text; not-included rows after the included ones", () => {
    const one = [
      {
        id: "pro",
        name: "Pro",
        price: 24,
        features: ["Payment reminders"],
        limits: [
          { label: "Workspaces", value: "5", icon: "LayoutGrid" },
          { label: "Seats", value: "Up to 10" },
        ],
        notIncluded: ["SSO and audit log"],
        integrations: [{ name: "Stripe", src: "/stripe.svg" }, { name: "Slack", logo: React.createElement("svg", {}) }, { name: "Plain" }],
        integrationsTotal: 8,
      },
    ];
    const out = h(PricingPlans, { plans: one, interval: "month", onIntervalChange() {}, onSelect() {} });
    assert.match(out, /<dl[^>]*aria-label="Pro limits"/);
    assert.match(out, /<dt[^>]*><span class="[^"]*_limitIcon_\w+[^"]*" aria-hidden="true"><svg[^>]*width="16"[^]*?<\/span>Workspaces<\/dt><dd class="[^"]*_limitValue_\w+[^"]*">5<\/dd>/);
    assert.match(out, /<dt[^>]*>Seats<\/dt><dd[^>]*>Up to 10<\/dd>/);
    assert.match(out, /<ul[^>]*aria-label="Pro connects, 3 of 8"/);
    assert.match(out, /_connectsCount_\w+[^>]*>3 of 8</);
    assert.match(out, /<img[^>]*src="\/stripe.svg"[^>]*alt="Stripe"/);
    assert.match(out, /role="img" aria-label="Slack"/);
    assert.match(out, />Plain</);
    assert.match(out, /<ul[^>]*aria-label="Pro does not include"[^>]*>[^]*SSO and audit log/);
    assert.doesNotMatch(out, /Not included/);
    // Order on the card: limits, connects, included, not included.
    const order = ["Pro limits", "Pro connects", "Pro includes", "Pro does not include"].map((label) => out.indexOf(label));
    assert.deepEqual([...order].sort((x, y) => x - y), order);
  });

  test("ledger: without integrationsTotal the count is the number alone", () => {
    const one = [{ id: "pro", name: "Pro", price: 24, features: ["x"], integrations: [{ name: "Stripe" }, { name: "Slack" }] }];
    const out = h(PricingPlans, { plans: one, interval: "month", onIntervalChange() {}, onSelect() {} });
    assert.match(out, /aria-label="Pro connects, 2"/);
    assert.match(out, /_connectsCount_\w+[^>]*>2</);
  });

  test("featuresVisible shows the first rows (included, then not included) and folds the rest behind a ghost Button", () => {
    const one = [{ id: "pro", name: "Pro", price: 24, features: ["a1", "a2"], notIncluded: ["n1", "n2", "n3"] }];
    const out = h(PricingPlans, { plans: one, featuresVisible: 3, interval: "month", onIntervalChange() {}, onSelect() {} });
    const fold = out.match(/<button[^>]*aria-expanded="false"[^>]*aria-controls="([^"]+)"[^>]*>[^]*?All 5 features/);
    assert.ok(fold, "fold button");
    assert.match(out, new RegExp(`<div id="${fold[1]}"`));
    const shown = out.match(/aria-label="Pro includes"[^>]*>([^]*?)<\/ul>/)[1];
    assert.ok(shown.includes("a1") && shown.includes("a2"));
    const excluded = out.match(/aria-label="Pro does not include"[^>]*>([^]*?)<\/ul>/)[1];
    assert.ok(excluded.includes("n1") && !excluded.includes("n2") && !out.includes("n3"));
    // featuresVisible at or above the row count: no fold.
    const all = h(PricingPlans, { plans: one, featuresVisible: 5, interval: "month", onIntervalChange() {}, onSelect() {} });
    assert.doesNotMatch(all, /aria-expanded/);
    assert.ok(all.includes("n3"));
  });

  test("savingsLabel sits before the switch", () => {
    const out = h(PricingPlans, { plans, savingsLabel: "2 months free with yearly", interval: "month", onIntervalChange() {}, onSelect() {} });
    assert.ok(out.indexOf("2 months free with yearly") < out.indexOf('aria-label="Billing interval"'));
  });

  test("without the ledger props nothing new renders", () => {
    const out = html();
    assert.doesNotMatch(out, /<dl|does not include|connects|aria-expanded/);
  });
});
