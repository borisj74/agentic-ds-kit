/**
 * Chat answer as a page: no assistant mark, a flush chart with Chat's own title row and the latest
 * point marked, plain follow-up pills, a file icon on sources, and the follow-up placeholder.
 * SSR through the CSS stub. Runs against the built kit (dist): build first (npm run build -w agentic-ds-kit).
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
let Chat;
let KitLabelsProvider;

before(async () => {
  React = await import("react");
  ({ renderToStaticMarkup } = await import("react-dom/server"));
  ({ Chat } = await import("../dist/ui/Chat/Chat.js"));
  ({ KitLabelsProvider } = await import("../dist/ui/shared/labels.js"));
});

function render(props) {
  return renderToStaticMarkup(React.createElement(Chat, { title: "Assistant", messages: [], ...props }));
}

const QUESTION = { role: "user", content: "What drove MRR this period?", timestamp: "09:42" };
const ANSWER = {
  role: "assistant",
  content: "Growth came from new business.",
  steps: [{ label: "Read MRR", status: "done", durationMs: 800 }],
  parts: [
    { type: "metrics", items: [{ label: "MRR", value: "$412.6k", delta: "+10.9%", trend: "up" }] },
    {
      type: "chart",
      label: "MRR · weekly",
      range: "Aug 28 – Nov 20",
      data: [
        { label: "Aug 28", value: 360 },
        { label: "Sep 25", value: 380 },
        { label: "Nov 20", value: 412.6 },
      ],
    },
    {
      type: "table",
      columns: [
        { key: "m", header: "Movement" },
        { key: "a", header: "Amount", align: "end", numeric: true },
      ],
      rows: [{ m: "New", a: "$79.8k" }],
    },
    { type: "sources", label: "Sources: MRR movements · Last 3 months" },
    { type: "followups", items: ["How does churn split by plan?"] },
  ],
};

function inputPlaceholder(html) {
  return html.match(/<input[^>]*placeholder="([^"]*)"/)?.[1];
}

describe("Chat answer as a page", () => {
  test("the chart part is flush, named by its title and range, under Chat's own title row", () => {
    const html = render({ messages: [QUESTION, ANSWER] });
    const figure = html.match(/<figure[^>]*>/)?.[0] ?? "";
    assert.match(figure, /aria-label="MRR · weekly, Aug 28 – Nov 20"/);
    assert.ok(!figure.includes("data-kit-frame"), "no chart card around the plot");
    assert.ok(!html.includes("<figcaption"), "LineChart draws no header of its own");
    assert.match(html, /<p[^>]*aria-hidden="true"[^>]*><span[^>]*>MRR · weekly<\/span><span[^>]*>Aug 28 – Nov 20<\/span><\/p>/);
  });

  test("the chart comes in the order the parts give, under the figures and before the table", () => {
    const html = render({ messages: [QUESTION, ANSWER] });
    const order = ["Growth came from", "$412.6k", "MRR · weekly", "Movement", "Sources: MRR movements", "How does churn split"];
    let last = -1;
    for (const text of order) {
      const at = html.indexOf(text, last + 1);
      assert.ok(at > last, `${text} after the part before it`);
      last = at;
    }
  });

  test("follow-ups are plain pills with no icon", () => {
    const html = render({ messages: [QUESTION, ANSWER] });
    const button = html.match(/<button[^>]*>(?:(?!<\/button>).)*How does churn split by plan\?(?:(?!<\/button>).)*<\/button>/s)?.[0] ?? "";
    assert.ok(button, "follow-up button");
    assert.ok(!button.includes("<svg"), "no icon in the follow-up");
  });

  test("the placeholder asks for a follow-up once the thread has messages", () => {
    assert.equal(inputPlaceholder(render({ messages: [] })), "How can we help you?");
    assert.equal(inputPlaceholder(render({ messages: [QUESTION, ANSWER] })), "Ask a follow-up");
    assert.equal(inputPlaceholder(render({ messages: [QUESTION, ANSWER], placeholder: "Ask about this" })), "Ask about this");
  });

  test("the follow-up placeholder comes from KitLabels", () => {
    const html = renderToStaticMarkup(
      React.createElement(
        KitLabelsProvider,
        { labels: { chatFollowupPlaceholder: "Une autre question" } },
        React.createElement(Chat, { title: "Assistant", messages: [QUESTION, ANSWER] }),
      ),
    );
    assert.equal(inputPlaceholder(html), "Une autre question");
  });
});

describe("Chat answer page styles", () => {
  const css = readFileSync(new URL("../ui/Chat/Chat.module.css", import.meta.url), "utf8");
  const tsx = readFileSync(new URL("../ui/Chat/Chat.tsx", import.meta.url), "utf8");

  test("no assistant mark beside answers", () => {
    assert.ok(!/\.mark\s*\{/.test(css), "no .mark rule");
    assert.ok(!tsx.includes("styles.mark"), "no mark element");
  });

  test("grey header with a divider, no brand fill", () => {
    const header = css.match(/\.header \{[^}]*\}/)?.[0] ?? "";
    assert.match(header, /border-bottom: var\(--border-width-thin\) solid var\(--border-faint\)/);
    assert.match(header, /background: var\(--surface-card\)/);
    assert.ok(!css.includes("--fill-brand"), "no brand fill in Chat");
  });

  test("the chart part marks the latest point at 128", () => {
    assert.match(tsx, /highlightLast/);
    assert.match(tsx, /height=\{128\}/);
  });

  test("answer text steps down below the lg drawer width, and part motion is off under reduced motion", () => {
    assert.match(css, /@container chat \(width < 36rem\)/);
    assert.match(css, /prefers-reduced-motion: reduce\)\s*\{\s*\.message\[data-arrived\],\s*\.message\[data-arrived\] \.part/);
  });
});
