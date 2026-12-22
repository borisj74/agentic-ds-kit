/**
 * Table: sortable headers (click and keyboard), sortValue, stickyHeader, rowActions, state
 * (loading, empty, error with onRetry), opt-in stack, rowHref and Cell values in rows.
 * SSR for markup, jsdom for interaction. Runs against the built kit (dist); `npm test` builds first.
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

let JSDOM = null;
try {
  ({ JSDOM } = await import("jsdom"));
} catch {
  JSDOM = null;
}

let h;
let render;
let kit;

const COLUMNS = [
  { key: "customer", header: "Customer", sortable: true },
  { key: "status", header: "Status" },
  {
    key: "amount",
    header: "Amount",
    numeric: true,
    sortable: true,
    sortValue: (row) => Number(String(row.amount).replace(/[^0-9.]/g, "")),
  },
];

const ROWS = [
  { customer: "Northwind Traders", status: "Overdue", amount: "$12,450.00" },
  { customer: "Hooli", status: "Failed", amount: "$1,249.00" },
  { customer: "Initech", status: "Partly paid", amount: "$7,200.00" },
];

before(async () => {
  const React = await import("react");
  h = React.createElement;
  ({ renderToStaticMarkup: render } = await import("react-dom/server"));
  kit = {
    ...(await import("../dist/ui/Table/Table.js")),
    ...(await import("../dist/ui/Cell/Cell.js")),
  };
});

describe("Table markup", () => {
  test("compact is opt-in: only columns that ask for it get the class", () => {
    const html = render(
      h(kit.Table, {
        columns: [{ key: "customer", header: "Customer" }, { key: "status", header: "Status", compact: true }],
        rows: ROWS,
      }),
    );
    const heads = [...html.matchAll(/<th\s[^>]*class="([^"]*)"/g)].map((m) => m[1]);
    assert.ok(!/_compact_/.test(heads[0]), "default column unchanged");
    assert.match(heads[1], /_compact_/);
    const cells = [...html.matchAll(/<td\s[^>]*class="([^"]*)"/g)].map((m) => m[1]);
    assert.equal(cells.filter((c) => /_compact_/.test(c)).length, ROWS.length);
  });

  test("unchanged API: no sort buttons, no actions column, no busy flag", () => {
    const html = render(h(kit.Table, { columns: [{ key: "a", header: "A" }], rows: [{ a: "x" }] }));
    assert.doesNotMatch(html, /<button/);
    assert.doesNotMatch(html, /aria-sort/);
    assert.doesNotMatch(html, /aria-busy/);
  });

  test("sortable columns get aria-sort=none and a header button", () => {
    const html = render(h(kit.Table, { columns: COLUMNS, rows: ROWS }));
    assert.equal((html.match(/aria-sort="none"/g) ?? []).length, 2);
    assert.match(html, /<button type="button"[^>]*><span>Customer<\/span><svg/);
    assert.match(html, /stroke-width="2"/);
  });

  test("rowActions adds a last column named per row", () => {
    const html = render(
      h(kit.Table, { columns: COLUMNS, rows: ROWS, rowActions: () => [{ label: "Send reminder" }] }),
    );
    assert.match(html, /aria-label="Actions for Northwind Traders"/);
    assert.match(html, /aria-label="Actions for Hooli"/);
    assert.match(html, /<th scope="col"[^>]*><span[^>]*>Actions<\/span><\/th>/);
  });

  test("rowActionsAs=icons renders each action as an icon Button, not a menu, and the footer value stays under its column", () => {
    const html = render(
      h(kit.Table, {
        columns: COLUMNS,
        rows: ROWS,
        rowActions: (row) => [{ icon: "Pencil", ariaLabel: `Edit ${row.customer}` }],
        rowActionsAs: "icons",
        footer: { label: "Total", value: "$9" },
      }),
    );
    assert.match(html, /role="group" aria-label="Actions for Northwind Traders"/);
    assert.match(html, /<button[^>]*aria-label="Edit Northwind Traders"/);
    assert.doesNotMatch(html, /aria-haspopup="menu"/);
    assert.match(html, /<tfoot[\s\S]*>\$9<\/td><td[^>]*><\/td><\/tr><\/tfoot>/);
  });

  test("state=loading keeps the header and marks the region busy", () => {
    const html = render(h(kit.Table, { columns: COLUMNS, rows: ROWS, state: "loading" }));
    assert.match(html, /aria-busy="true"/);
    assert.match(html, /<th[^>]*>.*Customer/);
    assert.doesNotMatch(html, /Northwind/);
  });

  test("state=empty and rows=[] show Empty with emptyLabel", () => {
    for (const props of [{ rows: ROWS, state: "empty" }, { rows: [] }]) {
      const html = render(h(kit.Table, { columns: COLUMNS, emptyLabel: "No invoices match these filters.", ...props }));
      assert.match(html, /role="status"/);
      assert.match(html, /No invoices match these filters\./);
      assert.match(html, /colSpan="3"|colspan="3"/);
    }
  });

  test("state=error shows LoadError with errorMessage and Try again", () => {
    const html = render(
      h(kit.Table, { columns: COLUMNS, rows: ROWS, state: "error", errorMessage: "Couldn’t load invoices.", onRetry() {} }),
    );
    assert.match(html, /role="alert"/);
    assert.match(html, /Couldn’t load invoices\./);
    assert.match(html, />Try again</);
  });

  test("errorMessage has a default", () => {
    const html = render(h(kit.Table, { columns: COLUMNS, rows: ROWS, state: "error" }));
    assert.match(html, /Couldn’t load this table\./);
  });

  test("rowHref links the first cell", () => {
    const html = render(h(kit.Table, { columns: COLUMNS, rows: ROWS, rowHref: (_row, i) => `/invoices/${i}` }));
    assert.match(html, /<a href="\/invoices\/0"[^>]*>Northwind Traders<\/a>/);
  });

  test("rowTone highlight marks only that row, with no ARIA state; default and no rowTone leave rows plain", () => {
    const plain = render(h(kit.Table, { columns: COLUMNS, rows: ROWS }));
    assert.ok(!plain.includes("data-row-tone"));
    const html = render(h(kit.Table, { columns: COLUMNS, rows: ROWS, rowTone: (row) => (row.customer === "Hooli" ? "highlight" : "default") }));
    const rows = [...html.matchAll(/<tr[^>]*>/g)].map((m) => m[0]).slice(1);
    assert.equal(rows.filter((tr) => tr.includes('data-row-tone="highlight"')).length, 1);
    assert.match(html, /<tr[^>]*data-row-tone="highlight"[^>]*><td[^>]*>Hooli/);
    assert.ok(!/aria-(selected|current)/.test(html));
  });

  test("rowTone danger marks each row it names, with no ARIA state", () => {
    const html = render(h(kit.Table, { columns: COLUMNS, rows: ROWS, rowTone: (row) => (row.status === "Overdue" || row.status === "Failed" ? "danger" : "default") }));
    const rows = [...html.matchAll(/<tr[^>]*>/g)].map((m) => m[0]).slice(1);
    assert.equal(rows.filter((tr) => tr.includes('data-row-tone="danger"')).length, 2);
    assert.ok(!html.includes('data-row-tone="highlight"'));
    assert.ok(!/aria-(selected|current|invalid)/.test(html));
  });

  test("groupBy puts one full-width colgroup header before each group, with meta after a hidden comma", () => {
    const groupBy = (row) => (row.customer === "Initech" ? { id: "b", label: "Yesterday" } : { id: "a", label: "Today", meta: "2 invoices" });
    const html = render(h(kit.Table, { columns: COLUMNS, rows: ROWS, rowActions: () => [], groupBy }));
    const heads = [...html.matchAll(/<th scope="colgroup" colSpan="4"[^>]*>(.*?)<\/th>/g)].map((m) => m[1].replace(/<[^>]+>/g, ""));
    assert.deepEqual(heads, ["Today, 2 invoices", "Yesterday"]);
    assert.ok(html.indexOf(">Today<") < html.indexOf(">Northwind Traders<"));
    assert.ok(html.indexOf(">Hooli<") < html.indexOf(">Yesterday<") && html.indexOf(">Yesterday<") < html.indexOf(">Initech<"));
    const plain = render(h(kit.Table, { columns: COLUMNS, rows: ROWS }));
    assert.ok(!plain.includes("colgroup"), "no groupBy, no header rows");
  });

  test("expanded renders one full-width row right under the row with that id; none without it", () => {
    const rows = ROWS.map((row, index) => ({ ...row, id: `r${index}` }));
    const content = h("p", { id: "detail-r1" }, "Hooli detail");
    const html = render(h(kit.Table, { columns: COLUMNS, rows, rowActions: () => [], expanded: { id: "r1", content } }));
    assert.equal((html.match(/<td colSpan="4"[^>]*>/g) ?? []).length, 1);
    const hooli = html.indexOf(">Hooli<");
    const detail = html.indexOf('id="detail-r1"');
    assert.ok(hooli < detail && detail < html.indexOf(">Initech<"), "the detail row sits right under its row");
    assert.ok(!render(h(kit.Table, { columns: COLUMNS, rows })).includes("colSpan"), "no expanded, no extra row");
    assert.ok(!render(h(kit.Table, { columns: COLUMNS, rows, expanded: { id: "missing", content } })).includes("detail-r1"));
  });

  test("expanded takes an array and opens each named row; one object renders the same as before", () => {
    const rows = ROWS.map((row, index) => ({ ...row, id: `r${index}` }));
    const open = (id) => ({ id, content: h("p", { id: `detail-${id}` }, "Detail") });
    const html = render(h(kit.Table, { columns: COLUMNS, rows, expanded: [open("r2"), open("r0"), open("missing")] }));
    assert.equal((html.match(/<td colSpan="3"[^>]*>/g) ?? []).length, 2);
    assert.ok(html.indexOf('id="detail-r0"') < html.indexOf('id="detail-r2"'), "rows keep table order");
    const one = render(h(kit.Table, { columns: COLUMNS, rows, expanded: open("r1") }));
    assert.equal(one, render(h(kit.Table, { columns: COLUMNS, rows, expanded: [open("r1")] })));
    assert.equal(render(h(kit.Table, { columns: COLUMNS, rows, expanded: [] })), render(h(kit.Table, { columns: COLUMNS, rows })));
  });

  test("rowActionsAs=buttons renders up to 3 labelled, non-primary Buttons in a named group", { skip: !JSDOM }, () => {
    const rowActions = (row) => [
      { label: "Approve", ariaLabel: `Approve ${row.customer}`, appearance: "solid", mode: "primary" },
      { label: "Skip", appearance: "ghost" },
      { label: "Review" },
      { label: "Fourth" },
    ];
    const html = render(h(kit.Table, { columns: COLUMNS, rows: ROWS.slice(0, 1), rowActions, rowActionsAs: "buttons", footer: { label: "Total", value: "$1" } }));
    const dom = new JSDOM(html);
    const doc = dom.window.document;
    const group = doc.querySelector('[role="group"]');
    assert.equal(group.getAttribute("aria-label"), `Actions for ${ROWS[0].customer}`);
    const buttons = [...group.querySelectorAll("button")];
    assert.deepEqual(buttons.map((button) => button.textContent), ["Approve", "Skip", "Review"]);
    for (const button of buttons) assert.ok(!/(^|\s|_)(solid|primary)(_|\s|$)/.test(button.className), button.className);
    assert.equal(doc.getElementById(buttons[0].getAttribute("aria-labelledby")).textContent, `Approve ${ROWS[0].customer}`);
    assert.equal(buttons[1].hasAttribute("aria-labelledby"), false);
    for (const cell of [doc.querySelector("thead th:last-child"), doc.querySelector("tfoot td:last-child")]) {
      assert.match(cell.className, /actionsAuto/);
    }
    const menu = render(h(kit.Table, { columns: COLUMNS, rows: ROWS, rowActions }));
    assert.ok(!menu.includes("actionsAuto"), "menu stays the default");
  });

  test("rowDividers none adds one class on the region and keeps the table markup the same", () => {
    const base = render(h(kit.Table, { columns: COLUMNS, rows: ROWS }));
    const none = render(h(kit.Table, { columns: COLUMNS, rows: ROWS, rowDividers: "none" }));
    const cls = (html) => html.match(/^<div[^>]*class="([^"]*)"/)[1].split(" ");
    assert.equal(cls(none).length, cls(base).length + 1, "one extra class");
    assert.ok(!cls(render(h(kit.Table, { columns: COLUMNS, rows: ROWS, rowDividers: "default" }))).some((c) => !cls(base).includes(c)));
    assert.equal(none.replace(/^<div[^>]*>/, ""), base.replace(/^<div[^>]*>/, ""), "rows, header and cells unchanged");
  });

  test("Cell values render in rows and name the row menu", () => {
    const rows = [{ customer: h(kit.Cell, { type: "text", label: "Acme Logistics" }), status: "Open", amount: "$9,600.00" }];
    const html = render(h(kit.Table, { columns: COLUMNS, rows, rowActions: () => [{ label: "Open" }] }));
    assert.match(html, /data-nistha="cell"|Acme Logistics/);
    assert.match(html, /aria-label="Actions for Acme Logistics"/);
  });
});

describe("Table interaction", { skip: JSDOM ? false : "jsdom is not installed" }, () => {
  test("clicking and pressing Enter on a sortable header cycles asc, desc, off", async () => {
    const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost/" });
    const { window } = dom;
    for (const [k, v] of Object.entries({ window, document: window.document, navigator: window.navigator, HTMLElement: window.HTMLElement, Node: window.Node })) {
      Object.defineProperty(globalThis, k, { value: v, configurable: true, writable: true });
    }
    window.matchMedia ??= () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    const React = await import("react");
    const { createRoot } = await import("react-dom/client");
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    await React.act(async () => root.render(h(kit.Table, { columns: COLUMNS, rows: ROWS })));

    const firstCells = () => [...container.querySelectorAll("tbody tr")].map((tr) => tr.querySelector("td").textContent);
    const amountTh = () => container.querySelectorAll("th")[2];
    const amountButton = amountTh().querySelector("button");

    await React.act(async () => amountButton.click());
    assert.equal(amountTh().getAttribute("aria-sort"), "ascending");
    assert.deepEqual(firstCells(), ["Hooli", "Initech", "Northwind Traders"], "sortValue sorts numbers, not strings");

    // A native button activates on Enter; jsdom does not synthesize the click, so fire what the browser would.
    amountButton.focus();
    assert.ok(document.activeElement === amountButton);
    await React.act(async () => {
      amountButton.dispatchEvent(new window.KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
      amountButton.click();
    });
    assert.equal(amountTh().getAttribute("aria-sort"), "descending");
    assert.deepEqual(firstCells(), ["Northwind Traders", "Initech", "Hooli"]);

    await React.act(async () => amountButton.click());
    assert.equal(amountTh().getAttribute("aria-sort"), "none");
    assert.deepEqual(firstCells(), ["Northwind Traders", "Hooli", "Initech"], "third press restores the given order");
    assert.ok(document.activeElement === amountButton, "focus stays on the header button");

    await React.act(async () => root.unmount());
  });

  test("Try again calls onRetry", async () => {
    const React = await import("react");
    const { createRoot } = await import("react-dom/client");
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    let calls = 0;
    await React.act(async () =>
      root.render(h(kit.Table, { columns: COLUMNS, rows: ROWS, state: "error", onRetry: () => (calls += 1) })),
    );
    const button = [...container.querySelectorAll("button")].find((b) => b.textContent === "Try again");
    await React.act(async () => button.click());
    assert.equal(calls, 1);
    await React.act(async () => root.unmount());
  });
});

describe("Table frozen first column", { skip: JSDOM ? false : "jsdom is not installed" }, () => {
  test("the region marks a sideways scroll, clears it at rest, and still calls onScroll", async () => {
    const React = await import("react");
    const { createRoot } = await import("react-dom/client");
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    let calls = 0;
    await React.act(async () => root.render(h(kit.Table, { columns: COLUMNS, rows: ROWS, onScroll: () => (calls += 1) })));
    const region = container.querySelector('[role="region"]');
    assert.equal(region.hasAttribute("data-scrolled-x"), false, "no edge at rest");

    region.scrollLeft = 40;
    await React.act(async () => region.dispatchEvent(new window.Event("scroll", { bubbles: true })));
    assert.equal(region.hasAttribute("data-scrolled-x"), true);

    region.scrollLeft = 0;
    await React.act(async () => region.dispatchEvent(new window.Event("scroll", { bubbles: true })));
    assert.equal(region.hasAttribute("data-scrolled-x"), false);
    assert.equal(calls, 2, "a consumer onScroll still runs");
    await React.act(async () => root.unmount());
  });
});

describe("Table frozen first column before hydration", { skip: JSDOM ? false : "jsdom is not installed" }, () => {
  test("a region already scrolled sideways when React hydrates shows the edge without a new scroll", async () => {
    const React = await import("react");
    const { hydrateRoot } = await import("react-dom/client");
    const container = document.createElement("div");
    document.body.appendChild(container);
    const element = h(kit.Table, { columns: COLUMNS, rows: ROWS });
    container.innerHTML = render(element);
    const region = container.querySelector('[role="region"]');
    assert.equal(region.hasAttribute("data-scrolled-x"), false, "server markup has no edge");
    region.scrollLeft = 40;

    let root;
    await React.act(async () => {
      root = hydrateRoot(container, element);
    });
    assert.equal(region.hasAttribute("data-scrolled-x"), true);
    await React.act(async () => root.unmount());
  });

  test("the consumer ref still receives the region", async () => {
    const React = await import("react");
    const { createRoot } = await import("react-dom/client");
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    const ref = React.createRef();
    await React.act(async () => root.render(h(kit.Table, { columns: COLUMNS, rows: ROWS, ref })));
    assert.ok(ref.current === container.querySelector('[role="region"]'));
    await React.act(async () => root.unmount());
    assert.equal(ref.current, null);
  });
});

describe("Table CSS: frozen first column and header min-width", () => {
  const css = readFileSync(new URL("../dist/ui/Table/Table.kit.css", import.meta.url), "utf8");
  const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ selector: m[1].trim(), body: m[2] }));

  test("first header and body cells stick to the inline start", () => {
    const hit = rules.find((r) => /\._th_\w+:first-child/.test(r.selector) && /\._td_\w+:first-child/.test(r.selector) && /position:\s*sticky/.test(r.body));
    assert.ok(hit, "a sticky rule on the first th and td");
    assert.match(hit.body, /inset-inline-start:\s*0/);
  });

  test("the edge uses border-faint and shows only while scrolled sideways", () => {
    const edge = rules.find((r) => /:first-child[^,]*::after/.test(r.selector) && /--border-faint/.test(r.body));
    assert.ok(edge, "an ::after edge in border-faint");
    assert.match(edge.body, /opacity:\s*0/);
    const shown = rules.find((r) => /\[data-scrolled-x\]/.test(r.selector));
    assert.ok(shown);
    assert.match(shown.body, /opacity:\s*1/);
  });

  test("the actions header keeps its 56px column instead of the text-column min-width", () => {
    const hit = rules.find((r) => /--layout-metrics-min/.test(r.body));
    assert.match(hit.selector, /\._th_\w+:not\(\._numeric_\w+\):not\(\._actions_\w+/);
  });
  test("compact (opt-in) columns skip the text-column min-width and fit their content", () => {
    const hit = rules.find((r) => /--layout-metrics-min/.test(r.body));
    // compact sits in the last :not() list, so specificity is unchanged and the stack reset still wins.
    assert.match(hit.selector, /\._th_\w+:not\(\._numeric_\w+\):not\(\._actions_\w+,\s*\._compact_\w+\)/);
    assert.match(hit.selector, /\._td_\w+:not\(\._numeric_\w+\):not\(\._state_\w+\):not\(\._actions_\w+,\s*\._compact_\w+\)/);
    const compact = rules.find((r) => /(^|\*\/)\s*\._compact_\w+$/.test(r.selector));
    assert.ok(compact, "a compact rule");
    assert.match(compact.body, /width:\s*1%/);
  });
});

describe("Table CSS: highlight edges and stacked corners", () => {
  const css = readFileSync(new URL("../dist/ui/Table/Table.kit.css", import.meta.url), "utf8");
  const rules = (text) => [...text.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ selector: m[1].trim(), body: m[2] }));
  const stackCss = css.slice(css.indexOf("@container"));

  test("separate borders, so cell corners round in every browser", () => {
    const table = rules(css).find((r) => /^\._table_\w+$/.test(r.selector));
    assert.match(table.body, /border-collapse:\s*separate/);
    assert.match(table.body, /border-spacing:\s*0/);
  });

  test("the row just before a highlighted row hides its line, so no doubled line sits above the highlight", () => {
    const hit = rules(css).find((r) => /:has\(\+\s*\._tr_\w+\._highlight_\w+\)\s+\._td_\w+/.test(r.selector));
    assert.ok(hit, "a :has(+ .highlight) rule on the previous row's cells");
    assert.match(hit.body, /border-bottom-color:\s*transparent/);
  });

  test("stacked layout with rowDividers none: first and last cells drop their hover corners", () => {
    const hit = rules(stackCss).find(
      (r) => /\._stack_\w+\._noDividers_\w+ \._tbody_\w+ \._tr_\w+:hover \._td_\w+:first-child/.test(r.selector) && /:last-child/.test(r.selector),
    );
    assert.ok(hit, "a stacked hover rule for first and last cells");
    assert.match(hit.body, /border-radius:\s*0/);
  });
});

describe("Table CSS: footer under a highlighted last row", () => {
  const css = readFileSync(new URL("../dist/ui/Table/Table.kit.css", import.meta.url), "utf8");
  const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ selector: m[1].trim(), body: m[2] }));

  test("the footer drops its top line when the last body row is highlighted, so no doubled line", () => {
    const hit = rules.find((r) => /\._tbody_\w+:has\(>\s*\._tr_\w+\._highlight_\w+:last-child\)\s*\+\s*\._tfoot_\w+ \._td_\w+/.test(r.selector));
    assert.ok(hit, "a tbody:has(highlighted last row) + tfoot rule");
    assert.match(hit.body, /border-top-color:\s*transparent/);
  });

  test("no dead rules on footer rows", () => {
    // A stacked footer row is a flex row, so its rules are live; only table-row footers would be dead.
    assert.ok(!rules.some((r) => /\._tfoot_\w+ \._tr_\w+/.test(r.selector) && !/\._stack_\w+/.test(r.selector)));
  });
});
