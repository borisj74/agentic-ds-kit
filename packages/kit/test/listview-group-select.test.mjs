/**
 * ListView opt-ins: group description and groupSelectAll. SSR render through the CSS stub. Runs against the
 * built kit (dist): build first (npm run build -w agentic-ds-kit).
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
let ListView;

before(async () => {
  React = await import("react");
  ({ renderToStaticMarkup } = await import("react-dom/server"));
  ({ ListView } = await import("../dist/ui/ListView/ListView.js"));
});

const items = [
  { id: "owner", primary: "Priya Shah", group: "owner", disabled: true },
  { id: "a", primary: "Ana Kovač", group: "members" },
  { id: "t", primary: "Tomás Reyes", group: "members" },
];
const groups = [
  { id: "owner", label: "Owner", description: "Everything, including billing" },
  { id: "members", label: "Members", description: "Create and send invoices" },
];

function render(props) {
  return renderToStaticMarkup(React.createElement(ListView, { label: "Team", items, groups, ...props }));
}

const checkboxes = (html) => html.match(/<input[^>]*type="checkbox"[^>]*>/g) ?? [];

describe("ListView group description", () => {
  test("renders the description after the label, inside the group's label", () => {
    const html = render();
    assert.match(html, /id="[^"]*-members-label"[^>]*>(?:<span[^>]*>)*Members<\/span><span[^>]*>Create and send invoices<\/span>/);
  });

  test("a group without description renders the label alone, as before", () => {
    const html = renderToStaticMarkup(
      React.createElement(ListView, { label: "Team", items, groups: [{ id: "members", label: "Members" }] }),
    );
    assert.match(html, /<span class="[^"]*">Members<\/span>/);
    assert.doesNotMatch(html, /Create and send invoices/);
  });
});

describe("ListView groupSelectAll", () => {
  test("off by default: no header checkbox", () => {
    const html = render({ selection: "multiple" });
    assert.equal(html.match(/Select all in/g), null);
  });

  test("ignored without selection multiple or with collapsibleGroups", () => {
    assert.equal(render({ groupSelectAll: true }).match(/Select all in/g), null);
    assert.equal(render({ groupSelectAll: true, selection: "multiple", collapsibleGroups: true }).match(/Select all in/g), null);
  });

  test("a group with enabled rows gets a named checkbox; one with none keeps an empty slot", () => {
    const html = render({ selection: "multiple", groupSelectAll: true });
    assert.ok(html.includes('aria-label="Select all in Members"'));
    assert.ok(!html.includes('aria-label="Select all in Owner"'));
  });

  test("indeterminate when some enabled rows are selected, checked when all are", () => {
    const some = checkboxes(render({ selection: "multiple", groupSelectAll: true, selected: ["t"] })).find((tag) =>
      tag.includes("Select all in Members"),
    );
    assert.ok(some && !/\schecked=""/.test(some), "some selected is not checked");
    const all = checkboxes(render({ selection: "multiple", groupSelectAll: true, selected: ["a", "t"] })).find((tag) =>
      tag.includes("Select all in Members"),
    );
    assert.ok(all && /\schecked=""/.test(all), "all selected is checked");
  });

  test("the group stays labelled by its text, not the checkbox", () => {
    const html = render({ selection: "multiple", groupSelectAll: true });
    const id = html.match(/role="group" aria-labelledby="([^"]*-members-label)"/)?.[1];
    assert.ok(id);
    assert.match(html, new RegExp(`<span id="${id}"`));
  });
});
