/**
 * SettingsPreferencesScreen, Paper "B · One sheet": one centred column (layout-container-sm) for the
 * PageHeader and the sheet, four Section sm (no FieldSet, no Card) split by hairlines, Appearance as a
 * field inside Chats, the Custom instructions Switch in its Section heading with its state word, no
 * hint lines, the memories as a bare MemoryPanel with the count on the Section, and the SaveBar with
 * savedAt. Also loading and empty. Runs against the built kit (dist): build first
 * (npm run build -w agentic-ds-kit). CSS imports are stubbed so it renders with react-dom/server.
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
let SettingsPreferencesScreen;

before(async () => {
  React = await import("react");
  ({ renderToStaticMarkup } = await import("react-dom/server"));
  ({ SettingsPreferencesScreen } = await import("../dist/ui/SettingsPreferencesScreen/SettingsPreferencesScreen.js"));
});

const render = (props = {}) => renderToStaticMarkup(React.createElement(SettingsPreferencesScreen, props));
const text = (out) => out.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
const source = readFileSync(new URL("../ui/SettingsPreferencesScreen/SettingsPreferencesScreen.tsx", import.meta.url), "utf8");

describe("SettingsPreferencesScreen one sheet", () => {
  test("header and sheet share one layout-container-sm column", () => {
    const out = render();
    assert.equal((out.match(/class="layout-container-sm[ "]/g) ?? []).length, 2);
    assert.match(out, /<h1[^>]*>Preferences<\/h1>/);
    assert.match(text(out), /Only changes things for you, in new chats\./);
  });

  test("four Sections at h2, in Paper's order and words, no FieldSet or Card", () => {
    const out = render();
    const headings = [...out.matchAll(/<h2[^>]*>([^<]+)<\/h2>/g)].map((m) => m[1]);
    assert.deepEqual(headings, ["Chats", "Chat tools", "Custom instructions", "What the assistant remembers"]);
    assert.doesNotMatch(out, /<fieldset/);
    assert.doesNotMatch(source, /from "\.\.\/(FieldSet|Card)"/);
    const words = text(out);
    for (const line of [
      "Auto picks a model for each message. Pick one to always use it.",
      "What the assistant may use without asking.",
      "Tell the assistant about you and how you like replies.",
      "Product designer on a small team. I work mostly in Paper and React.",
    ]) {
      assert.ok(words.includes(line), line);
    }
  });

  test("Appearance is a field in Chats: a md SegmentedControl named Appearance", () => {
    const out = render();
    const chats = out.slice(out.indexOf(">Chats</h2>"), out.indexOf(">Chat tools</h2>"));
    assert.match(chats, /role="radiogroup"[^>]*aria-label="Appearance"|aria-label="Appearance"[^>]*role="radiogroup"/);
    assert.doesNotMatch(source, /<SegmentedControl[^>]*size="sm"/);
  });

  test("Custom instructions: the Switch and its state word are in the heading row, no hints", () => {
    const out = render();
    const section = out.slice(out.indexOf(">Custom instructions</h2>"), out.indexOf(">What the assistant remembers</h2>"));
    const header = section.slice(0, section.indexOf("</header>"));
    assert.match(header, /role="switch"[^>]*aria-checked="true"|aria-checked="true"[^>]*role="switch"/);
    assert.match(header, /aria-label="Custom instructions"/);
    assert.match(header, /<span[^>]*aria-hidden="true"[^>]*>On<\/span>/);
    assert.doesNotMatch(out, /Use custom instructions/);
    assert.doesNotMatch(source, /hint=/);
  });

  test("memories: bare MemoryPanel, count on the Section, visible Forget per row", () => {
    const out = render();
    const section = out.slice(out.indexOf(">What the assistant remembers</h2>"));
    assert.match(section, /data-variant="bare"/);
    assert.match(section.slice(0, section.indexOf("</header>")), />3</);
    assert.equal((section.match(/>Forget</g) ?? []).length, 3);
    assert.match(text(section), /Only you can see these; forgetting one takes it out of future chats\./);
  });

  test("SaveBar: saved with savedAt reads Saved at", () => {
    assert.match(text(render({ savedAt: "10:42" })), /Saved at 10:42/);
    assert.match(text(render()), /All changes saved/);
  });

  test("empty: No memories yet with Start a chat, no count", () => {
    const out = render({ empty: true });
    const section = out.slice(out.indexOf(">What the assistant remembers</h2>"));
    assert.match(text(section), /No memories yet/);
    assert.match(text(section), /Start a chat/);
    assert.doesNotMatch(section.slice(0, section.indexOf("</header>")), />3</);
  });

  test("loading: aria-busy, four Section headings, no SaveBar, Loading preferences once", () => {
    const out = render({ loading: true });
    assert.match(out, /<main[^>]*aria-busy="true"/);
    assert.equal((out.match(/<h2/g) ?? []).length, 4);
    assert.doesNotMatch(out, /Save changes/);
    assert.equal((out.match(/Loading preferences/g) ?? []).length, 1);
  });
});
