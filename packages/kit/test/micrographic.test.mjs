/**
 * Micrographic: every scene in the contract renders with its code and copy, the props do what the
 * contract says, and the CSS keeps to tokens and stops under reduced motion. Server-rendered
 * against dist; `npm test` builds first. CSS imports are stubbed.
 */
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { register } from "node:module";
import { dirname, join } from "node:path";
import { before, describe, test } from "node:test";
import { fileURLToPath } from "node:url";

register(
  "data:text/javascript," +
    encodeURIComponent(`
export async function load(url, context, next) {
  if (url.endsWith(".css")) return { format: "module", source: "", shortCircuit: true };
  return next(url, context);
}`),
);

const kitRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const contract = JSON.parse(readFileSync(join(kitRoot, "contracts/micrographic.json"), "utf8"));
const uiDir = join(kitRoot, "ui/Micrographic");
const sources = readdirSync(uiDir, { recursive: true })
  .filter((file) => /\.(css|tsx?)$/.test(file))
  .map((file) => ({ file, text: readFileSync(join(uiDir, file), "utf8") }));

const CODES = {
  "dot-matrix": "05.DOT",
  "token-spectrum": "30.SPC",
  "request-flow": "31.FLO",
  "agent-orbits": "32.ORB",
  "tool-latency": "33.TOP",
  "reply-stream": "34.WAV",
  "branch-merge": "35.MRG",
  "release-stamp": "40.STM",
};

let render;

before(async () => {
  const React = await import("react");
  const { renderToStaticMarkup } = await import("react-dom/server");
  const { Micrographic } = await import("../dist/ui/Micrographic/Micrographic.js");
  render = (props) => renderToStaticMarkup(React.createElement(Micrographic, props));
});

/** Text outside the aria-hidden drawing: what a screen reader hears. */
const spoken = (html) => html.replace(/<svg[\s\S]*<\/svg>/, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

describe("Micrographic scenes", () => {
  test("the contract lists exactly the eight scenes", () => {
    assert.deepEqual(contract.props.scene.values, Object.keys(CODES));
  });

  test("each scene has its code, a title, two notes and a drawing with no broken numbers", () => {
    for (const [scene, code] of Object.entries(CODES)) {
      const html = render({ scene });
      assert.match(html, /^<figure/, scene);
      assert.ok(spoken(html).startsWith(`${code} `), `${scene}: ${spoken(html)}`);
      assert.equal((html.match(/_meta_[^>]*>[^<]+</g) ?? []).length, 2, `${scene}: two footer notes`);
      assert.match(html, /aria-hidden="true"><svg/, scene);
      assert.doesNotMatch(html, /NaN|undefined|Infinity/, scene);
      assert.equal(render({ scene }), html, `${scene}: same markup every time`);
    }
  });

  test("footer counts match what is drawn", () => {
    const orbits = render({ scene: "agent-orbits" });
    const [, agents, rings] = orbits.match(/(\d+) agents \/\/ (\d+) orbits/);
    const discs = (d) => (d.match(/M/g) ?? []).length;
    const paths = [...orbits.matchAll(/<path d="([^"]+)"/g)].map((match) => match[1]);
    assert.equal(discs(paths[0]), Number(rings));
    assert.equal(discs(paths[2]) + 1, Number(agents), "the others plus the tracked agent");

    const latency = render({ scene: "tool-latency" });
    assert.equal((latency.match(/H0z"/g) ?? []).length, Number(latency.match(/(\d+) traces/)[1]));
  });
});

describe("Micrographic props", () => {
  test("copy props replace the scene's own, and the code stays", () => {
    const html = render({ scene: "reply-stream", title: "Replies", metaStart: "Left", metaEnd: "Right", live: "En vivo" });
    assert.equal(spoken(html), "34.WAV Replies En vivo Left Right");
  });

  test("no live, no badge", () => {
    assert.doesNotMatch(render({ scene: "dot-matrix" }), /_outline_/);
    assert.match(render({ scene: "dot-matrix", live: "Live" }), /_outline_[^>]*>Live</);
  });

  test("tone dark sets data-theme on the root; auto leaves the page theme alone", () => {
    assert.match(render({ scene: "dot-matrix", tone: "dark" }), /^<figure[^>]*data-theme="dark"/);
    assert.doesNotMatch(render({ scene: "dot-matrix" }), /data-theme/);
  });

  test("paused, className and other attributes land on the root", () => {
    const html = render({ scene: "dot-matrix", paused: true, className: "mine", id: "tile" });
    assert.match(html, /^<figure[^>]*id="tile"/);
    assert.match(html, /^<figure[^>]*class="[^"]*_paused_[^"]* mine"/);
  });
});

describe("Micrographic source", () => {
  const css = sources.filter(({ file }) => file.endsWith(".css"));

  test("no raw colours and no script-driven motion", () => {
    for (const { file, text } of sources) {
      assert.doesNotMatch(text, /["\s:(]#[0-9a-f]{3,8}\b(?=[;\s,)])|rgb\(|hsl\(|--color-/i, file);
      assert.doesNotMatch(text, /requestAnimationFrame|setInterval|"use client"/, file);
    }
  });

  test("every loop is timed by the motion tokens", () => {
    const text = css.map((entry) => entry.text).join("\n");
    assert.doesNotMatch(text, /\b\d*\.?\d+m?s\b/, "no raw durations");
    for (const [, steps] of text.matchAll(/var\(--motion-duration-600\) \* (\d+)/g)) {
      assert.ok(steps >= 4 && steps <= 18, `${steps} steps is outside 2 to 9s`);
    }
  });

  test("reduced motion and paused reach every scene from the frame", () => {
    const frame = css.find(({ file }) => file === "Micrographic.module.css").text;
    assert.match(frame, /@media \(prefers-reduced-motion: reduce\) \{\s*\.root \.drawing \* \{\s*animation: none;/);
    assert.match(frame, /\.paused \.drawing \* \{\s*animation-play-state: paused;/);
    assert.doesNotMatch(css.map((entry) => entry.text).join("\n"), /:hover/, "pointing at a tile does not stop it");
  });
});
