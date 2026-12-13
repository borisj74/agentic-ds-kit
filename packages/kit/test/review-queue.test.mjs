/**
 * DocumentPreview and ReviewQueueScreen: region naming and tones, the toolbar, and the screen's
 * queue, confidence words, blocked approval, naming of Approve and Reject, and its states. Runs
 * against the built kit (dist): build first (npm run build -w agentic-ds-kit). CSS imports are
 * stubbed so the pieces render on the server with react-dom/server.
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

let React;
let renderToStaticMarkup;
let DocumentPreview;
let ReviewQueueScreen;
let SAMPLE;

before(async () => {
  React = await import("react");
  ({ renderToStaticMarkup } = await import("react-dom/server"));
  ({ DocumentPreview } = await import("../dist/ui/DocumentPreview/DocumentPreview.js"));
  ({ ReviewQueueScreen } = await import("../dist/ui/ReviewQueueScreen/ReviewQueueScreen.js"));
  ({ SAMPLE_REVIEW_ITEMS: SAMPLE } = await import("../dist/ui/ReviewQueueScreen/reviewQueue.sample.js"));
});

const regions = [
  { id: "po", label: "PO number, 61% confidence (low)", box: { x: 8, y: 30, w: 32, h: 4 }, tone: "low" },
  { id: "total", label: "Invoice total, 97% confidence", box: { x: 60, y: 85, w: 32, h: 5 } },
  { id: "p2", label: "On page 2", box: { x: 1, y: 1, w: 1, h: 1 }, page: 2 },
];

describe("DocumentPreview", () => {
  const render = (props = {}) =>
    renderToStaticMarkup(React.createElement(DocumentPreview, { fileName: "INV-7731.pdf", regions, ...props }));

  test("a named section with a focusable page region", () => {
    const out = render();
    assert.match(out, /<section[^>]*aria-labelledby=/);
    assert.ok(out.includes(">Document preview</h2>"));
    assert.match(out, /role="region" aria-label="INV-7731.pdf, page 1 of 1" tabindex="0"/);
  });

  test("each region on the page is a named button; the active one is pressed", () => {
    const out = render({ activeId: "total" });
    assert.match(out, /<button[^>]*aria-label="PO number, 61% confidence \(low\)" aria-pressed="false"/);
    assert.match(out, /<button[^>]*aria-label="Invoice total, 97% confidence" aria-pressed="true"/);
    assert.ok(!out.includes("On page 2"), "other pages' regions stay hidden");
  });

  test("issue is its own tone, beside low and default", () => {
    const source = readFileSync(new URL("../ui/DocumentPreview/DocumentPreview.tsx", import.meta.url), "utf8");
    assert.match(source, /region\.tone === "issue" && styles\.issue/);
    assert.match(source, /region\.tone === "low" && styles\.low/);
  });

  test("toolbar: page of pages, zoom with a live percent, Download named by the file", () => {
    const out = render({ onDownload: () => {} });
    assert.ok(out.includes("Page 1 of 1"));
    assert.ok(out.includes('aria-label="Zoom out"') && out.includes('aria-label="Zoom in"'));
    assert.match(out, /<output[^>]*aria-live="polite"[^>]*>100%<\/output>/);
    assert.ok(out.includes('aria-label="Download INV-7731.pdf"'));
    assert.ok(!render().includes("Download"), "no Download without onDownload");
    assert.ok(!out.includes("Previous page"), "no paging on a one-page file");
    assert.ok(render({ pageCount: 3, page: 2 }).includes("Previous page"));
  });

  test("zoom clamps to 50–200 in steps of 25", () => {
    assert.match(render({ zoom: 330 }), />200%</);
    assert.match(render({ zoom: 10 }), />50%</);
    assert.match(render({ defaultZoom: 112 }), />100%</);
  });

  test("loading: aria-busy and one Loading document label", () => {
    const out = render({ loading: true });
    assert.match(out, /<section[^>]*aria-busy="true"/);
    assert.equal(out.match(/Loading document/g)?.length, 1);
    assert.ok(!out.includes("aria-pressed"));
  });
});

describe("ReviewQueueScreen", () => {
  const render = (props = {}) => renderToStaticMarkup(React.createElement(ReviewQueueScreen, props));

  test("renders its own main with the sample queue and summary line", () => {
    const out = render();
    assert.match(out, /<main[^>]*aria-label="Review queue"/);
    assert.ok(out.includes("12 pending · 3 urgent · median handle time 1m 42s"));
    assert.ok(out.includes("All 12") && out.includes("Urgent 3") && out.includes("Mine 5"));
    assert.ok(out.includes("Approve 4 high-confidence"));
  });

  test("the queue is a listbox and the first item is selected", () => {
    const out = render();
    assert.match(out, /role="listbox"[^>]*aria-label="Review queue"|aria-label="Review queue"[^>]*role="listbox"/);
    assert.match(out, /role="option"[^>]*aria-selected="true"/);
  });

  test("Approve & post and Reject are named by the item", () => {
    const out = render();
    assert.match(out, /aria-labelledby="[^"]*-approve [^"]*-subject"/);
    assert.match(out, /aria-labelledby="[^"]*-reject [^"]*-subject"/);
    assert.ok(out.includes('aria-keyshortcuts="A"') && out.includes('aria-keyshortcuts="R"'));
  });

  test("confidence is in words; low confidence says so", () => {
    const out = render({ selectedId: "inv-7731" });
    assert.ok(out.includes("61% · Low confidence"));
    assert.ok(out.includes("96% confidence"));
    assert.ok(out.includes("61% · Low confidence. Check this against the document."));
    assert.ok(out.includes(">Low confidence<"));
    assert.ok(out.includes('aria-label="Show PO number in fields, issue: PO-7782 not found, 61% · Low confidence"'));
    assert.ok(out.includes('aria-label="Show Tax in fields, 66% · Low confidence"'));
  });

  test("blocked: the issue, its fix, and Approve off with the reason", () => {
    const out = render({ selectedId: "inv-7731" });
    assert.ok(out.includes("PO-7782 not found"));
    assert.ok(out.includes("Use PO-7728") && out.includes("Open in NetSuite"));
    assert.ok(out.includes("Resolve 1 issue to approve"));
    const approve = out.match(/<button[^>]*-approve[^>]*>/)?.[0] ?? "";
    assert.ok(approve.includes('disabled=""') && /aria-describedby="[^"]*-blocked"/.test(approve));
    assert.ok(!render().includes("Resolve 1 issue to approve"), "the first sample item is ready");
  });

  test("A Tidy: the queue is grouped by due, with counts, and rows show priority and reason only", () => {
    const out = render();
    for (const [label, count] of [["Due within an hour", 3], ["Later today", 5], ["This week", 4]]) {
      assert.ok(out.includes(label), label);
      assert.ok(new RegExp(`${label}[\\s\\S]{0,400}?>${count}<`).test(out), `${label} count ${count}`);
    }
    assert.ok(out.includes("Over the $10,000 approval limit"));
    assert.ok(!out.includes("AP intake · Over the"), "no workflow on the row");
    assert.equal(SAMPLE.filter((item) => item.due === "week").length, 4);
  });

  test("A Tidy: item head has only the time-left Badge, priority on the meta line", () => {
    const out = render({ selectedId: "inv-7731" });
    assert.ok(out.includes("High priority · AP intake · "));
    assert.ok(out.includes("Received 09:14") && !out.includes("Received Today"));
    const head = out.slice(out.indexOf("itemHead"), out.indexOf("itemScroll"));
    assert.ok(head.includes(">12m left<"), "time-left Badge beside the title");
    assert.ok(!head.includes(">High priority<"), "no priority Badge");
  });

  test("A Tidy: page Alert with an outline fix, fields without a Card, to check first", () => {
    const out = render({ selectedId: "inv-7731" });
    assert.ok(!/>Warning</.test(out), "no tone word above the issue title");
    assert.ok(out.includes("Extracted fields") && out.includes("8 fields · 2 to check"));
    assert.match(out, /<h3[^>]*>Extracted fields<\/h3>/);
    const order = ["PO number", "Tax", "Vendor", "Invoice number"].map((label) => out.indexOf(`>${label}<`));
    assert.deepEqual([...order].sort((a, b) => a - b), order, "fields to check come first");
    const screen = readFileSync(new URL("../ui/ReviewQueueScreen/ReviewQueueScreen.tsx", import.meta.url), "utf8");
    assert.ok(!screen.includes('from "../Card"'));
    assert.ok(screen.includes('placement="page"') && !screen.includes('placement="inline"'));
    assert.ok(/appearance: "outline"/.test(screen), "the fix is outline, Approve & post stays the one primary");
    assert.ok(/<IconButton[\s\S]*?ariaLabel=\{`Reassign \$\{entry\.title\}`\}[\s\S]*?size="lg"/.test(screen), "phone Reassign");
  });

  test("one solid primary Button in the source: Approve & post", () => {
    const screen = readFileSync(new URL("../ui/ReviewQueueScreen/ReviewQueueScreen.tsx", import.meta.url), "utf8");
    const preview = readFileSync(new URL("../ui/DocumentPreview/DocumentPreview.tsx", import.meta.url), "utf8");
    const solid = (source) => (source.match(/<Button\b[^>]*>/gs) ?? []).filter((tag) => !/appearance=/.test(tag));
    assert.equal(solid(screen).length, 1);
    assert.match(solid(screen)[0], /approveId/);
    assert.equal(solid(preview).length, 0);
  });

  test("high-confidence count: no issue and every field at 90 or more", () => {
    const high = SAMPLE.filter((item) => !item.issue && item.fields.every((field) => field.confidence >= 90));
    assert.equal(high.length, 4);
    const out = render({ items: SAMPLE.slice(3, 5) });
    assert.ok(out.includes("Approve 2 high-confidence"));
    assert.ok(out.includes("2 pending · 0 urgent"));
    assert.ok(!out.includes("median handle time"), "no median unless passed");
  });

  test("sample items draw a printed invoice whose lines add up to the subtotal", () => {
    const out = render({ selectedId: "inv-7731" });
    for (const text of ["Bill to", "Northwind Traders", "Unit price", "Payment terms", "Tax (8%)", "Total due"]) {
      assert.ok(out.includes(text), text);
    }
    const money = (value) => Math.round(Number(value.replace(/[^0-9.]/g, "")) * 100);
    for (const item of SAMPLE) {
      const page = renderToStaticMarkup(item.document.page);
      const amounts = [...page.matchAll(/\$[0-9,]+\.[0-9]{2}/g)].map((m) => money(m[0]));
      const subtotal = money(item.fields.find((f) => f.id === "subtotal").value);
      const tax = money(item.fields.find((f) => f.id === "tax").value);
      const total = money(item.fields.find((f) => f.id === "total").value);
      // Three lines: unit and amount on each, so the amounts are every second figure from the second.
      const lineAmounts = [amounts[1], amounts[3], amounts[5]];
      assert.equal(lineAmounts.reduce((a, b) => a + b, 0), subtotal, item.id);
      assert.equal(subtotal + tax, total, item.id);
    }
  });

  test("the item header and footer sit outside the scrolling part", () => {
    const out = render({ selectedId: "inv-7731" });
    const head = out.indexOf("itemHead");
    const scroll = out.indexOf("itemScroll");
    assert.ok(head === -1 || head < scroll, "head before scroll");
    assert.ok(out.lastIndexOf("PO-7782 not found") > out.indexOf("Received 09:14"));
  });

  test("workspace and user reach the app nav", () => {
    const out = render({ workspace: { name: "Acme Ops" }, user: { name: "Sam Lee", email: "sam@acme.example" } });
    assert.ok(out.includes("Acme Ops") && out.includes("Sam Lee"));
    assert.ok(!out.includes("Alex Morgan"));
  });

  test("empty: Queue is clear, no bulk approve", () => {
    for (const props of [{ empty: true }, { items: [] }]) {
      const out = render(props);
      assert.ok(out.includes("Queue is clear"));
      assert.ok(!out.includes("high-confidence"));
    }
  });

  test("loading: main is busy and the Skeletons say Loading review queue once", () => {
    const out = render({ loading: true });
    assert.match(out, /<main[^>]*aria-busy="true"/);
    assert.equal(out.match(/Loading review queue/g)?.length, 1);
    assert.ok(!out.includes("high-confidence"));
  });

  test("lucide icons keep the default stroke", () => {
    for (const file of ["../ui/ReviewQueueScreen/ReviewQueueScreen.tsx", "../ui/DocumentPreview/DocumentPreview.tsx"]) {
      assert.ok(!/strokeWidth=/.test(readFileSync(new URL(file, import.meta.url), "utf8")));
    }
  });
});

describe("key hints on touch and narrow screens", () => {
  test("every key hint hides under (hover: none) and (pointer: coarse) and below --grid-breakpoint-sm", () => {
    const rule = "@media (hover: none) and (pointer: coarse), (width < 40rem)";
    const places = {
      "../ui/Button/Button.module.css": ".shortcut",
      "../ui/shared/review.module.css": ".hint",
      "../ui/shared/shortcut.module.css": ".keys",
      "../ui/Command/Command.module.css": ".footer",
      "../ui/CommentThread/CommentThread.module.css": ".hint",
      "../ui/ReviewQueueScreen/ReviewQueueScreen.module.css": ".keyHints",
    };
    for (const [file, selector] of Object.entries(places)) {
      const css = readFileSync(new URL(file, import.meta.url), "utf8");
      const at = css.indexOf(rule);
      assert.ok(at >= 0, `${file}: has the rule`);
      const block = css.slice(at, css.indexOf("}\n}", at) + 3);
      assert.ok(block.includes(selector) && block.includes("display: none"), `${file}: hides ${selector}`);
      assert.ok(css.slice(Math.max(0, at - 200), at).includes("--grid-breakpoint-sm"), `${file}: names the token`);
    }
  });
});
