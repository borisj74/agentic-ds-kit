/**
 * PageHeader profile: avatar beside the title (always Avatar xl, hidden when it repeats the title)
 * and a decorative cover above the title row. With neither prop the markup is unchanged.
 * SSR through the CSS stub against dist.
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
let render;

before(async () => {
  React = await import("react");
  const { renderToStaticMarkup } = await import("react-dom/server");
  const { PageHeader } = await import("../dist/ui/PageHeader/PageHeader.js");
  render = (props) => renderToStaticMarkup(React.createElement(PageHeader, { title: "Ana Ruiz", ...props }));
});

const count = (html, re) => (html.match(re) ?? []).length;
const img = (src) => React.createElement("img", { src, alt: "" });

describe("PageHeader profile", () => {
  test("no avatar or cover: no avatar, no cover wrapper, same markup as with both undefined", () => {
    const plain = render({ subtitle: "@ana · Lisbon" });
    assert.equal(render({ subtitle: "@ana · Lisbon", avatar: undefined, cover: undefined }), plain);
    assert.doesNotMatch(plain, /data-nistha="avatar"|role="img"|<img/);
    assert.doesNotMatch(plain, /aria-hidden="true"/);
  });

  test("avatar renders a kit Avatar at size xl before the h1", () => {
    const html = render({ avatar: { name: "Northwind Traders", shape: "square" } });
    const avatarAt = html.indexOf('aria-label="Northwind Traders"');
    assert.ok(avatarAt > -1, "expected the Avatar fallback named Northwind Traders");
    assert.ok(avatarAt < html.indexOf("<h1"), "avatar comes before the title");
    // dist CSS modules hash class names as _name_hash_line.
    assert.match(html, /<span class="[^"]*_xl_[^"]*_square_[^"]*" role="img" aria-label="Northwind Traders"/);
  });

  test("an avatar whose name matches the title is hidden; another name is announced", () => {
    const same = render({ title: " Ana Ruiz ", avatar: { name: "ana ruiz" } });
    assert.match(same, /<span class="[^"]*" aria-hidden="true"><span[^>]*aria-label="ana ruiz"/);
    const other = render({ title: "Account", avatar: { name: "Ana Ruiz" } });
    assert.match(other, /aria-label="Ana Ruiz"/);
    assert.doesNotMatch(other, /aria-hidden="true"><span[^>]*aria-label="Ana Ruiz"/);
  });

  test("cover renders in an aria-hidden wrapper ahead of the title row", () => {
    const html = render({ cover: img("/cover.jpg"), avatar: { name: "Ana Ruiz" } });
    const m = html.match(/<header[^>]*><div class="[^"]*" aria-hidden="true"><img src="\/cover.jpg" alt=""\/><\/div>/);
    assert.ok(m, "expected the cover wrapper as the header's first child");
  });

  test("cover sits under the breadcrumb trail", () => {
    const html = render({
      cover: img("/cover.jpg"),
      breadcrumbs: [{ label: "People", href: "#" }, { label: "Ana Ruiz" }],
    });
    assert.ok(html.indexOf('aria-label="Breadcrumb"') < html.indexOf('<img src="/cover.jpg"'));
  });

  test("still exactly one h1, the title", () => {
    const html = render({ cover: img("/cover.jpg"), avatar: { name: "Ana Ruiz", src: "/ana.jpg" } });
    assert.equal(count(html, /<h1/g), 1);
    assert.match(html, /<h1[^>]*>Ana Ruiz<\/h1>/);
  });
});
