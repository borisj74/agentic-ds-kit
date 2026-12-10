/**
 * AgentInbox, one at a time: the selected item (or the first) is in front in a labelled, polite
 * region with a compact pager; Up next leaves it out; question and recap icons are muted; the
 * first render has no arrival motion.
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
let AgentInbox;

before(async () => {
  React = await import("react");
  ({ renderToStaticMarkup } = await import("react-dom/server"));
  ({ AgentInbox } = await import("../dist/ui/AgentInbox/AgentInbox.js"));
});

const noop = () => {};
const ITEMS = [
  {
    id: "migrate",
    agentName: "Migrate DB",
    type: "approval",
    preview: "Run 0042_drop_legacy.sql on staging?",
    time: "2m",
    approval: {
      title: "Migrate DB needs your OK",
      risk: "high",
      action: { kind: "command", command: "psql $STAGING_URL -f migrations/0042_drop_legacy.sql", target: "staging" },
    },
  },
  { id: "style", agentName: "Docs sweep", type: "question", preview: "Which style guide?", time: "8m", question: { question: "Which style guide?" } },
  { id: "flaky", agentName: "Flaky test hunt", type: "failure", preview: "3 tests failed", time: "21m", read: true },
  { id: "billing", agentName: "Billing refactor", type: "recap", preview: "Done · 4 files changed", time: "1h", read: true },
];

function render(props) {
  return renderToStaticMarkup(React.createElement(AgentInbox, { items: ITEMS, onSelect: noop, onFilterChange: noop, ...props }));
}

/** The markup of the Up next list only. */
function queueOf(html) {
  const start = html.indexOf("<ul class=\"_list_");
  return start === -1 ? "" : html.slice(start, html.indexOf("</ul>", start));
}

describe("AgentInbox one at a time", () => {
  test("with no selection, the first item is in front and Up next leaves it out", () => {
    const html = render({});
    assert.match(html, /role="region"[^>]*aria-label="Approval from Migrate DB"/);
    assert.match(html, /Migrate DB needs your OK/);
    assert.match(html, /Up next · (<!-- -->)?3/);
    const queue = queueOf(html);
    assert.doesNotMatch(queue, /Migrate DB/);
    assert.match(queue, /Docs sweep/);
  });

  test("selectedId brings that item to the front", () => {
    const html = render({ selectedId: "billing" });
    assert.match(html, /aria-label="Recap from Billing refactor"/);
    assert.doesNotMatch(queueOf(html), /Billing refactor/);
    assert.match(queueOf(html), /Migrate DB/);
  });

  test("a selection outside the filter falls back to the first filtered item", () => {
    const html = render({ selectedId: "migrate", filter: "failure" });
    assert.match(html, /aria-label="Failure from Flaky test hunt"/);
    // One item: no pager and no Up next.
    assert.doesNotMatch(html, /Previous page/);
    assert.doesNotMatch(html, /Up next/);
  });

  test("the focus region and the Up next count are polite; rows point at the region", () => {
    const html = render({});
    const region = html.match(/<div id="([^"]+)"[^>]*role="region"[^>]*>/);
    assert.ok(region, "focus region renders");
    assert.match(region[0], /aria-live="polite"/);
    assert.match(region[0], /tabindex="-1"/);
    assert.match(html, /<p id="[^"]+" class="_queueLabel_\w+" aria-live="polite">Up next/);
    const rows = queueOf(html).match(/<button[^>]*>/g) ?? [];
    assert.equal(rows.length, 3);
    for (const row of rows) assert.match(row, new RegExp(`aria-controls="${region[1]}"`));
  });

  test("the pager is a compact kit Pagination with a polite status", () => {
    const html = render({ selectedId: "style" });
    assert.match(html, /<nav[^>]*aria-label="All items"/);
    assert.match(html, /Previous page/);
    assert.match(html, /Next page/);
    assert.match(html, /aria-live="polite"><span aria-hidden="true">2 of 4<\/span><span[^>]*>Page 2 of 4</);
  });

  test("unread is said in text", () => {
    const html = render({});
    assert.match(queueOf(html), /, unread/);
  });

  test("question and recap icons are muted; approval and failure keep their hue (class hooks)", () => {
    const html = render({ selectedId: "billing" });
    const queue = queueOf(html);
    // Only approval and failure carry a type class (their icon hue); question and recap stay muted.
    assert.match(queue, /class="_row_\w+ _approval_\w+"/);
    assert.match(queue, /class="_row_\w+" aria-controls/);
    assert.match(queue, /class="_row_\w+ _failure_\w+ _read_\w+"/);
  });

  test("first render has no arrival motion and no focus swap", () => {
    const html = render({});
    assert.doesNotMatch(html, /data-arrived/);
    assert.doesNotMatch(html, /_swapped_/);
  });

  test("Mark all read renders as a text button and a narrow IconButton", () => {
    const html = render({ onMarkAllRead: noop });
    assert.match(html, /aria-label="Mark all read"/);
    assert.match(html, />Mark all read</);
  });

  test("loading, empty and error keep their kit states", () => {
    assert.match(render({ items: [], loading: true }), /aria-busy="true"/);
    assert.match(render({ items: [] }), /All caught up/);
    assert.match(render({ items: [], error: "Couldn't load the inbox.", onRetry: noop }), /role="alert"/);
  });
});
