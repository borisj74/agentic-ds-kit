/**
 * Tabs orientation (SSR): vertical renders a vertical tablist, ignores overflow="more" and wraps each
 * label so a count sits at the end; the default horizontal Tabs has no aria-orientation, as before.
 * Keyboard coverage is in overlays.keyboard.test.mjs. Runs against the built kit (dist): build first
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

let h;
let Tabs;

const items = [
  { id: "general", label: "General", icon: "Settings", content: "General panel" },
  { id: "notifications", label: "Notifications", count: 3, content: "Notifications panel" },
  { id: "security", label: "Security", content: "Security panel" },
];

before(async () => {
  const React = await import("react");
  const { renderToStaticMarkup } = await import("react-dom/server");
  h = (type, props) => renderToStaticMarkup(React.createElement(type, props));
  ({ Tabs } = await import("../dist/ui/Tabs/Tabs.js"));
});

describe("Tabs orientation", () => {
  test("vertical renders a vertical tablist", () => {
    const html = h(Tabs, { items, orientation: "vertical", ariaLabel: "Settings" });
    assert.match(html, /role="tablist"[^>]*aria-orientation="vertical"/);
    assert.match(html, /data-axis="vertical"/);
    assert.match(html, /aria-selected="true"[^>]*>.*General/);
  });

  test("vertical ignores overflow=\"more\": every tab stays in the list and there is no More menu", () => {
    const html = h(Tabs, { items, orientation: "vertical", overflow: "more" });
    assert.equal((html.match(/role="tab"/g) ?? []).length, items.length);
    assert.ok(!html.includes(">More<"));
  });

  test("the count is still part of the tab's name", () => {
    const html = h(Tabs, { items, orientation: "vertical" });
    assert.match(html, /<span[^>]*>Notifications<\/span>.*3/);
  });

  test("a tab's count shows in full, with no 99+ cap", () => {
    const html = h(Tabs, { items: [{ id: "affected", label: "Affected", count: 386, content: "Affected panel" }, ...items] });
    const plain = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
    assert.ok(plain.includes("Affected 386"), plain);
    assert.ok(!plain.includes("99+"));
  });

  test("horizontal (default) is unchanged: no aria-orientation, no axis, plain label", () => {
    const html = h(Tabs, { items });
    assert.ok(!html.includes("aria-orientation"));
    assert.ok(!html.includes("data-axis"));
    assert.match(html, /<button[^>]*role="tab"[^>]*>(<svg[^]*?<\/svg>)?General<\/button>/);
  });
});
