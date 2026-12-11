/**
 * Card footer opt-ins: actions[].iconStart and stackFooter, with the defaults unchanged.
 * SSR through the CSS stub. Runs against the built kit (dist): build first
 * (npm run build -w agentic-ds-kit).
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

let h;
let Card;

before(async () => {
  const React = await import("react");
  const { renderToStaticMarkup } = await import("react-dom/server");
  h = (props) => renderToStaticMarkup(React.createElement(Card, props, "Body"));
  ({ Card } = await import("../dist/ui/Card/Card.js"));
});

const ACTIONS = [
  { label: "Share link", appearance: "outline", mode: "neutral" },
  { label: "Save to board", appearance: "solid", mode: "primary" },
];

const footerOf = (out) => out.slice(out.indexOf("<footer"));

describe("Card footer opt-ins", () => {
  test("default: footer Buttons are text only and the footer does not stack", () => {
    const out = h({ title: "Answer", actions: ACTIONS, onAsk: () => {}, askLabel: "Ask a follow-up" });
    const footer = footerOf(out);
    assert.equal((footer.match(/<svg/g) ?? []).length, 1, "only Ask's MessageCircle icon");
    assert.doesNotMatch(out, /_stackFooter_/);
    assert.doesNotMatch(out, /_footerStack_/);
  });

  test("iconStart on a footer action draws its icon", async () => {
    const { Link, Bookmark } = await import("lucide-react");
    const out = h({
      title: "Answer",
      actions: [
        { ...ACTIONS[0], iconStart: Link },
        { ...ACTIONS[1], iconStart: Bookmark },
      ],
    });
    assert.equal((footerOf(out).match(/<svg/g) ?? []).length, 2);
  });

  test("stackFooter marks the card and the footer, keeping DOM order Ask, then actions", () => {
    const out = h({ title: "Answer", actions: ACTIONS, onAsk: () => {}, askLabel: "Ask a follow-up", stackFooter: true });
    assert.match(out, /_stackFooter_/);
    assert.match(out, /_footerStack_/);
    const footer = footerOf(out);
    assert.ok(footer.indexOf("Ask a follow-up") < footer.indexOf("Share link"));
    assert.ok(footer.indexOf("Share link") < footer.indexOf("Save to board"));
  });

  test("the stack is a 30rem container query on the card", () => {
    const css = readFileSync(new URL("../ui/Card/Card.module.css", import.meta.url), "utf8");
    assert.match(css, /\.stackFooter\s*{\s*container: card-footer \/ inline-size;/);
    assert.match(css, /@container card-footer \(max-width: 30rem\)/);
  });
});
