/**
 * Link: inline and standalone variants, external (new tab, rel, hidden hint, aria-hidden icon),
 * linkAs router links, and passthrough. Runs against the built kit (dist); `npm test` builds first.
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
let render;
let Link;
let Badge;

before(async () => {
  const React = await import("react");
  h = React.createElement;
  ({ renderToStaticMarkup: render } = await import("react-dom/server"));
  ({ Link } = await import("../dist/ui/Link/Link.js"));
  ({ Badge } = await import("../dist/ui/Badge/Badge.js"));
});

describe("Link", () => {
  test("is exported from the package entry (JS and types)", () => {
    // Importing the whole entry pulls DocsNav's next/link, so read the built files instead.
    const js = readFileSync(new URL("../dist/src/index.js", import.meta.url), "utf8");
    const dts = readFileSync(new URL("../dist/src/index.d.ts", import.meta.url), "utf8");
    assert.match(js, /from "\.\.\/ui\/Link\/Link\.js"/);
    assert.match(js, /\bas Link\b/);
    assert.match(dts, /export \* from '\.\.\/ui\/Link';/);
  });

  test("inline by default: a native anchor with href and no target", () => {
    const html = render(h(Link, { href: "/docs/billing" }, "billing guide"));
    assert.match(html, /^<a [^>]*href="\/docs\/billing"/);
    assert.match(html, />billing guide<\/a>$/);
    assert.doesNotMatch(html, /target=/);
    assert.match(html, /class="[^"]*inline/);
  });

  test("standalone variant sets its class", () => {
    const html = render(h(Link, { href: "/team", variant: "standalone" }, "Manage team"));
    assert.match(html, /class="[^"]*standalone/);
  });

  test("external opens a new tab safely and says so to screen readers", () => {
    const html = render(h(Link, { href: "https://example.com", external: true, rel: "author" }, "Status"));
    assert.match(html, /target="_blank"/);
    assert.match(html, /rel="author noopener noreferrer"/);
    assert.match(html, /<svg[^>]*aria-hidden="true"/);
    assert.match(html, /<span[^>]*> \(opens in a new tab\)<\/span>/);
  });

  test("linkAs renders the router link; external ignores it", () => {
    const RouterLink = ({ href, className, children }) => h("a", { href, className, "data-router": "" }, children);
    assert.match(render(h(Link, { href: "/a", linkAs: RouterLink }, "A")), /data-router=""/);
    assert.doesNotMatch(render(h(Link, { href: "https://x.example", linkAs: RouterLink, external: true }, "X")), /data-router/);
  });

  test("passes other attributes to the anchor", () => {
    const html = render(h(Link, { href: "/a", id: "l1", "aria-current": "page", className: "extra" }, "A"));
    assert.match(html, /id="l1"/);
    assert.match(html, /aria-current="page"/);
    assert.match(html, /class="[^"]*extra/);
  });

  test("default output is byte-identical to the pre-chip markup", () => {
    // Pinned from main before the chip variant: inline and standalone must not change. The build
    // hashes CSS module names (_link_<hash>_<line>), so only that hash is folded back to the local name.
    const plain = (html) => html.replace(/_([A-Za-z]+)_[a-z0-9]{5}_\d+/g, "$1");
    assert.equal(
      plain(render(h(Link, { href: "/docs/billing" }, "billing guide"))),
      '<a href="/docs/billing" class="link inline">billing guide</a>',
    );
    assert.equal(
      plain(render(h(Link, { href: "/team", variant: "standalone" }, "Manage", " ", h("b", null, "team")))),
      '<a href="/team" class="link standalone">Manage <b>team</b></a>',
    );
  });

  test("chip renders one a, one tab stop, a non-focusable Badge and an aria-hidden arrow", () => {
    const arrow = h("svg", { "aria-hidden": "true", "data-arrow": "" });
    const html = render(
      h(
        Link,
        { href: "/changelog", variant: "chip", "aria-label": "New: Dashboard 2.0 is here, read the changelog" },
        h(Badge, { tone: "brand", size: "md" }, "New"),
        "Dashboard 2.0 is here",
        arrow,
      ),
    );
    assert.equal((html.match(/<a\b/g) ?? []).length, 1);
    assert.doesNotMatch(html, /<(button|input|select|textarea)\b/);
    assert.doesNotMatch(html, /tabindex=/);
    assert.match(html, /^<a [^>]*class="[^"]*chip/);
    assert.match(html, /aria-label="New: Dashboard 2\.0 is here, read the changelog"/);
    assert.match(html, /<svg[^>]*aria-hidden="true"[^>]*data-arrow=""/);
    // Badge first, then the message in its own span, then the arrow.
    assert.match(html, />New<\/span>.*<span class="[^"]*message[^"]*">Dashboard 2\.0 is here<\/span><svg/);
  });

  test("chip joins a text run into one message and leaves element children alone", () => {
    const html = render(h(Link, { href: "/a", variant: "chip" }, "Version ", 2, " is out"));
    assert.equal((html.match(/class="[^"]*message/g) ?? []).length, 1);
    assert.match(html, />Version 2 is out<\/span>/);
  });

  test("external chip keeps the external icon and the hidden hint", () => {
    const html = render(h(Link, { href: "https://status.example.com", variant: "chip", external: true }, "Status page"));
    assert.match(html, /target="_blank"/);
    assert.match(html, /> \(opens in a new tab\)<\/span>/);
    assert.match(html, />Status page<\/span><svg[^>]*aria-hidden="true"/);
  });

  test("chip nests a leading Badge with a pill corner and an even start inset, scoped to the chip", () => {
    const css = readFileSync(new URL("../ui/Link/Link.module.css", import.meta.url), "utf8");
    const badgeCss = readFileSync(new URL("../ui/Badge/Badge.module.css", import.meta.url), "utf8");
    assert.match(css, /\.chip > :first-child:not\(\.message\) \{\s*border-radius: var\(--radius-pill\);/);
    assert.match(css, /\.chip:has\(> :first-child:not\(\.message\)\) \{\s*padding-inline-start: var\(--space-1\);/);
    assert.match(css, /\.chip \{[^}]*padding: var\(--space-1\) var\(--space-3\);/);
    // Badge's own corner stays --radius-sm (4px, as Tag and Kbd) outside the chip.
    assert.match(badgeCss, /\.badge \{[^}]*border-radius: var\(--radius-sm\);/);
  });
});

