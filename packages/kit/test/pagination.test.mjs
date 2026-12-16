/**
 * Pagination: default markup, first/last, rows per page, page and range status, collapse, and
 * translated labels. Runs against the built kit (dist); `npm test` builds first.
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
let render;
let Pagination;
let KitLabelsProvider;

before(async () => {
  const React = await import("react");
  h = React.createElement;
  ({ renderToStaticMarkup: render } = await import("react-dom/server"));
  ({ Pagination } = await import("../dist/ui/Pagination/Pagination.js"));
  ({ KitLabelsProvider } = await import("../dist/ui/shared/labels.js"));
});

const pager = (props) => render(h(Pagination, { pageCount: 10, onPageChange() {}, ...props }));
const count = (html, re) => (html.match(re) ?? []).length;

describe("Pagination defaults", () => {
  test("names the nav Pagination; aria-label overrides", () => {
    assert.match(pager({ page: 2 }), /<nav[^>]*aria-label="Pagination"/);
    assert.match(pager({ page: 2, "aria-label": "Invoices pages" }), /<nav[^>]*aria-label="Invoices pages"/);
  });

  test("adds no picker, status, first/last or container without the new props", () => {
    const html = pager({ page: 2 });
    assert.doesNotMatch(html, /First page|Last page|Rows per page|role="status"|aria-haspopup/);
    assert.match(html, />Previous</);
    assert.match(html, />Next</);
  });

  test("aria-current=page sits on the current page button", () => {
    const html = pager({ page: 3 });
    assert.equal(count(html, /aria-current="page"/g), 1);
    assert.match(html, /<button[^>]*aria-current="page"[^>]*>[\s\S]*?3[\s\S]*?<\/button>/);
    assert.doesNotMatch(html, /<span[^>]*aria-current/);
  });
});

describe("Pagination showFirstLast", () => {
  test("adds named First page and Last page buttons", () => {
    const html = pager({ page: 5, showFirstLast: true });
    assert.match(html, /aria-label="First page"/);
    assert.match(html, /aria-label="Last page"/);
  });

  test("First page is disabled on page 1, Last page on the last page", () => {
    const button = (html, name) => html.match(new RegExp(`<button[^>]*aria-label="${name}"[^>]*>`))?.[0] ?? "";
    const first = pager({ page: 1, showFirstLast: true });
    assert.match(button(first, "First page"), /disabled/);
    assert.doesNotMatch(button(first, "Last page"), /disabled/);
    const last = pager({ page: 10, showFirstLast: true });
    assert.match(button(last, "Last page"), /disabled/);
    assert.doesNotMatch(button(last, "First page"), /disabled/);
  });
});

describe("Pagination rows per page", () => {
  test("shows a kit Select named Rows per page only with pageSizeOptions", () => {
    const html = pager({ page: 1, pageSize: 25, pageSizeOptions: [10, 25, 50], onPageSizeChange() {} });
    assert.match(html, /aria-haspopup="menu"[^>]*aria-label="Rows per page"|aria-label="Rows per page"[^>]*aria-haspopup="menu"/);
    assert.match(html, />25</);
    assert.doesNotMatch(pager({ page: 1, pageSizeOptions: [] }), /Rows per page/);
  });
});

describe("Pagination status", () => {
  test("page shows Page N of M in one polite live region", () => {
    const html = pager({ page: 3, pageCount: 12, status: "page" });
    assert.equal(count(html, /role="status"/g), 1);
    assert.match(html, /role="status" aria-live="polite" aria-atomic="true"[^>]*>Page 3 of 12</);
  });

  test("range shows the visible range and a spoken sentence", () => {
    const html = pager({ page: 2, pageCount: 10, status: "range", pageSize: 25, totalCount: 240 });
    assert.match(html, /26–50 of 240/);
    assert.match(html, /Showing 26 to 50 of 240 results/);
  });

  test("range clamps on the last page", () => {
    const html = pager({ page: 10, pageCount: 10, status: "range", pageSize: 25, totalCount: 240 });
    assert.match(html, /226–240 of 240/);
  });

  test("range with no rows says so", () => {
    const html = pager({ page: 1, pageCount: 1, status: "range", pageSize: 25, totalCount: 0 });
    assert.match(html, /0 of 0/);
    assert.match(html, /No results/);
  });

  test("range without totalCount falls back to page", () => {
    const html = pager({ page: 2, status: "range", pageSize: 25 });
    assert.match(html, /Page 2 of 10/);
    assert.doesNotMatch(html, /Showing/);
  });
});

describe("Pagination collapse", () => {
  test("narrow renders the full and the compact layout in one nav", () => {
    const html = pager({ page: 2, collapse: "narrow" });
    assert.equal(count(html, /<nav/g), 1);
    assert.match(html, />Previous</);
    assert.match(html, /aria-label="Previous page"/);
    assert.match(html, /2 of 10/);
  });

  test("compact wins over collapse and drops the extras", () => {
    const html = pager({ page: 2, compact: true, collapse: "narrow", showFirstLast: true, status: "page" });
    assert.doesNotMatch(html, />Previous<|First page|role="status"/);
    assert.match(html, /aria-label="Previous page"/);
  });
});

describe("Pagination labels", () => {
  test("every new label can be translated", () => {
    const html = render(
      h(
        KitLabelsProvider,
        {
          labels: {
            pagination: "Seitennavigation",
            firstPage: "Erste Seite",
            lastPage: "Letzte Seite",
            rowsPerPage: "Zeilen pro Seite",
            resultRange: (s, e, t) => `${s}–${e} von ${t}`,
            resultRangeStatus: (s, e, t) => `${s} bis ${e} von ${t} Ergebnissen`,
          },
        },
        h(Pagination, {
          page: 2,
          pageCount: 10,
          showFirstLast: true,
          pageSize: 25,
          pageSizeOptions: [10, 25],
          totalCount: 240,
          status: "range",
          onPageChange() {},
          onPageSizeChange() {},
        }),
      ),
    );
    assert.match(html, /<nav[^>]*aria-label="Seitennavigation"/);
    assert.match(html, /aria-label="Erste Seite"/);
    assert.match(html, /aria-label="Letzte Seite"/);
    assert.match(html, /aria-label="Zeilen pro Seite"/);
    assert.match(html, /26–50 von 240/);
    assert.match(html, /26 bis 50 von 240 Ergebnissen/);
  });
});
