/**
 * MemoryPanel polish: each row has a Brain mark, the age is its own span, "used here"
 * is a primary Badge, Forget's row button is neutral, and loading rows have a circle.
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
let MemoryPanel;

before(async () => {
  React = await import("react");
  ({ renderToStaticMarkup } = await import("react-dom/server"));
  ({ MemoryPanel } = await import("../dist/ui/MemoryPanel/MemoryPanel.js"));
});

const ITEMS = [
  { id: "a", content: "Prefers sentence case for headings", source: "from chat · 12 Oct", age: "3w", pinned: true, usedHere: true },
  { id: "b", content: "Uses pnpm, not npm", source: "from repo scan", age: "1d" },
];
const noop = () => {};
const html = (props) => renderToStaticMarkup(React.createElement(MemoryPanel, props));

describe("MemoryPanel polish", () => {
  test("rows: Brain mark, age in its own span, used here as a primary Badge", () => {
    const out = html({ items: ITEMS, onPin: noop, onEdit: noop, onDelete: noop });
    const rows = out.split("<li").slice(1);
    assert.equal(rows.length, 2);
    for (const row of rows) assert.match(row, /lucide-brain/, "Brain mark on every row");
    assert.match(rows[0], /<span>from chat · 12 Oct<\/span><span aria-hidden="true">·<\/span><span class="[^"]*_age_[^"]*">3w<\/span>/);
    assert.match(rows[0], /class="[^"]*_primary_[^"]*"[^>]*>Used here</);
    assert.doesNotMatch(out, /lucide-book-marked/);
  });

  test("Forget row button is neutral, not danger", () => {
    const out = html({ items: ITEMS, onDelete: noop });
    const forget = out.match(/<button[^>]*aria-label="Forget: Uses pnpm, not npm"[^>]*>/)[0];
    assert.match(forget, /_neutral_/);
    assert.doesNotMatch(forget, /_danger_/);
  });

  test("pin is the last row action, so Edit and Forget appear to its left without moving it", () => {
    const out = html({ items: ITEMS, onPin: noop, onEdit: noop, onDelete: noop });
    for (const row of out.split("<li").slice(1)) {
      const labels = [...row.matchAll(/aria-label="([A-Za-z]+):/g)].map((m) => m[1]);
      assert.deepEqual(labels.slice(-3), ["Edit", "Forget", labels.at(-1)]);
      assert.match(labels.at(-1), /^(Pin|Unpin)$/);
      const pin = row.match(/<button[^>]*aria-pressed="[^"]*"[^>]*>/)[0];
      assert.match(pin, /_pin_/, "pin carries the class that keeps it visible on pinned rows");
    }
  });

  test("loading rows start with a circle", () => {
    const out = html({ items: [], loading: true });
    assert.equal((out.match(/_circle_/g) ?? []).length, 3);
  });

  test("variant bare: no heading, count or row icons; Forget is a visible text Button", () => {
    const out = html({ items: ITEMS, variant: "bare", label: "What the assistant remembers", onDelete: noop, privacyNote: "Only you can see these." });
    assert.match(out, /<section[^>]*data-variant="bare"/);
    assert.match(out, /<section[^>]*aria-label="What the assistant remembers"/);
    assert.doesNotMatch(out, /<h3/);
    assert.doesNotMatch(out, /memories<\/span>/);
    const rows = out.split("<li").slice(1);
    assert.equal(rows.length, 2);
    for (const row of rows) {
      assert.doesNotMatch(row.split("<button")[0], /<svg/, "no leading row icon");
      // Visible "Forget"; aria-labelledby names it "Forget: <memory>".
      const id = row.match(/<span id="([^"]+)" hidden="">Forget: [^<]+<\/span>/)?.[1];
      assert.ok(id, "hidden name span");
      assert.match(row, new RegExp(`<button[^>]*aria-labelledby="${id}"[^>]*>(?:<span>)?Forget<`));
    }
    assert.match(out, /Only you can see these\./);
  });

  test("variant panel stays the default", () => {
    const out = html({ items: ITEMS, onDelete: noop });
    assert.match(out, /data-variant="panel"/);
    assert.match(out, /<h3/);
  });
});

