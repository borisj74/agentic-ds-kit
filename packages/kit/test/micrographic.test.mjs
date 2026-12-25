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
  "context-ring": "01.CTX",
  "token-heatmap": "02.HTM",
  "run-scope": "03.RUN",
  "agent-tree": "04.TRE",
  "cost-gauge": "06.CST",
  "bar-rank": "07.RNK",
  "scatter-field": "08.SCT",
  "donut-split": "09.SPL",
  "run-lanes": "10.LNS",
  "tool-trace": "11.TRC",
  "run-log": "12.LOG",
  "eval-grid": "13.EVL",
  "diff-strip": "14.DIF",
  "checkpoints": "15.CKP",
  "variant-race": "16.RCE",
  "runs-and-cost": "17.CMB",
  "daily-usage": "18.USG",
  "step-chain": "19.STP",
  "index-rings": "20.IDX",
  "runs-this-month": "21.MET",
  "invoice-sync": "22.SCH",
  "nightly-backup": "23.CAL",
  "support-queue": "24.KBN",
  "decision-tree": "25.DEC",
  "cited-answer": "26.CIT",
  "agent-fleet": "27.FLT",
  "verify-otp": "28.OTP",
  "risk-meter": "29.RSK",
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
  test("the contract lists exactly these scenes, and the note gives each code", () => {
    assert.deepEqual(contract.props.scene.values, Object.keys(CODES));
    for (const code of Object.values(CODES)) assert.ok(contract.props.scene.note.includes(code), code);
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
    const [, agents] = orbits.match(/(\d+) agents/);
    const discs = (d) => (d.match(/M/g) ?? []).length;
    const paths = [...orbits.matchAll(/<path d="([^"]+)"/g)].map((match) => match[1]);
    assert.equal(discs(paths[0]), 4, "four orbits");
    assert.equal(discs(paths[2]) + 1, Number(agents), "the others plus the tracked agent");

    const latency = render({ scene: "tool-latency" });
    assert.equal((latency.match(/H0z"/g) ?? []).length, Number(latency.match(/(\d+) traces/)[1]));

    const lanes = render({ scene: "run-lanes" });
    const grid = lanes.match(/<path d="([^"]+)"/)[1];
    assert.equal(discs(grid) - 1, Number(lanes.match(/(\d+) steps/)[1]), "one grid line more than steps");

    const tree = render({ scene: "agent-tree" });
    assert.equal((tree.match(/>running</g) ?? []).length, Number(tree.match(/(\d+) running/)[1]));
  });

  test("footer counts match what is drawn, scenes 11 to 20", () => {
    const count = (scene, unit) => Number(render({ scene }).match(new RegExp(`>(\\d+) ${unit}<`))[1]);
    const found = (scene, pattern) => (render({ scene }).match(pattern) ?? []).length;
    assert.equal(count("tool-trace", "spans"), found("tool-trace", />\d\.\d\ds</g));
    assert.equal(count("run-log", "running"), found("run-log", />running</g));
    assert.equal(count("checkpoints", "checkpoints"), found("checkpoints", />c\d</g));
    assert.equal(count("runs-and-cost", "weeks"), found("runs-and-cost", />\d+<\/text>/g));
    assert.equal(count("daily-usage", "days"), found("daily-usage", /_day_/g));
    assert.ok(render({ scene: "daily-usage" }).includes(`>day ${count("daily-usage", "days")}<`));
    assert.equal(count("step-chain", "steps"), found("step-chain", />\d<\/text>/g));
    assert.equal(count("index-rings", "sources"), found("index-rings", />\d+%</g));
  });

  test("footer counts match what is drawn, scenes 21 to 29", () => {
    const html = (scene) => render({ scene });
    const found = (scene, pattern) => (html(scene).match(pattern) ?? []).length;
    const footer = (scene, pattern) => Number(html(scene).match(pattern)[1]);

    const [, next] = html("invoice-sync").match(/>Next run (\d\d:\d\d)</);
    assert.ok(html("invoice-sync").includes(`>${next}</text>`), "the dial shows the time in the footer");
    const marks = html("invoice-sync").match(/<path d="([^"]+)"[^>]*stroke-width="4"/)[1];
    assert.equal(marks.match(/M/g).length + 1, footer("invoice-sync", />(\d+) a day</), "the other runs plus the next one");

    const [, today, nights] = html("nightly-backup").match(/>Day (\d+) of (\d+)</).map(Number);
    assert.equal(found("nightly-backup", /_night_/g), today, "every night so far");
    const rings = html("nightly-backup").match(/<path d="(M[^"]+)" class="[^"]*_strongLine_[^"]*"><\/path><g/)[1];
    assert.equal(rings.match(/M/g).length, nights - today, "every night to come");
    assert.equal(found("nightly-backup", /_inkLine_[^"]*_night_/g), footer("nightly-backup", />(\d+) failed</));

    const tasks = [...html("support-queue").matchAll(/>(\d+)<\/text>/g)].reduce((sum, [, count]) => sum + Number(count), 0);
    assert.equal(tasks, footer("support-queue", />(\d+) tasks</));
    assert.equal(found("support-queue", /_card_/g), footer("support-queue", />(\d+) moving</));

    assert.equal(found("decision-tree", />(refund|replace|escalate|wait)<\/text>/g), footer("decision-tree", />(\d+) options</));
    assert.equal(new Set(html("cited-answer").match(/\[\d\]/g)).size, footer("cited-answer", />(\d+) sources</));

    assert.equal(found("agent-fleet", /_glow_/g), footer("agent-fleet", />(\d+) of \d+ running</));
    assert.equal(found("agent-fleet", />agent-\d\d</g), footer("agent-fleet", />\d+ of (\d+) running</));
    assert.equal(found("agent-fleet", /M-7 7L7 -7/g), footer("agent-fleet", />(\d+) failed</));

    const [, entered, digits] = html("verify-otp").match(/>(\d) of (\d)</).map(Number);
    assert.equal(found("verify-otp", /_digit_/g), entered);
    assert.equal(digits - entered, footer("verify-otp", />(\d+) left</));
    assert.equal(footer("risk-meter", />Score (\d+)</), footer("risk-meter", /_figure_[^>]*>(\d+)</));
  });

  test("the eval percentages match the cells drawn for each version", () => {
    const html = render({ scene: "eval-grid" });
    const cases = Number(html.match(/>(\d+) cases</)[1]);
    const drawn = (part) => [...part.matchAll(/<path d="([^"]*)"([^>]*)/g)];
    const cells = (paths) => paths.reduce((sum, [, d]) => sum + (d.match(/z/g) ?? []).length, 0);
    for (const part of html.split(">candidate<")) {
      const paths = drawn(part);
      assert.equal(cells(paths), cases, "every case is drawn once");
      const passed = cells(paths.filter(([, , rest]) => rest.includes("_inkFill_")));
      assert.equal(Number(part.match(/>(\d+)% pass</)[1]), Math.round((passed / cases) * 100));
    }
  });

  test("the large numbers agree with the footers", () => {
    const share = (html) => Number(html.match(/>(\d+)%</)[1]);
    const ring = render({ scene: "context-ring" });
    const [, used, size] = ring.match(/(\d+)k of (\d+)k/);
    assert.equal(share(ring), Math.round((used / size) * 100));

    const gauge = render({ scene: "cost-gauge" });
    const [, spent] = gauge.match(/Spent \$([\d.]+)/);
    const [, budget] = gauge.match(/Budget \$([\d.]+)/);
    assert.equal(share(gauge), Math.round((spent / budget) * 100));
  });

  test("the footers fit a 280px tile", () => {
    for (const scene of Object.keys(CODES)) {
      const notes = [...render({ scene }).matchAll(/_meta_[^>]*>([^<]+)</g)].map((match) => match[1]);
      // 232px inside the tile, less a 16px gap, at about 7.2px a letter.
      assert.ok(notes.join("").length <= 30, `${scene}: ${notes.join(" / ")}`);
    }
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

  test("the contract names the large label size the scenes use", () => {
    assert.ok(css.some(({ text }) => text.includes("var(--type-size-body-lg)")));
    assert.ok(contract.tokens.includes("type.size.bodyLg"));
  });

  test("every loop is timed by the motion tokens", () => {
    const text = css.map((entry) => entry.text).join("\n");
    assert.doesNotMatch(text, /\b\d*\.?\d+m?s\b/, "no raw durations");
    for (const [, steps] of text.matchAll(/var\(--motion-duration-600\) \* (\d+)/g)) {
      assert.ok(steps >= 4 && steps <= 18, `${steps} steps is outside 2 to 9s`);
    }
  });

  test("the scenes numbered 01 to 29 loop in 2 to 6s", () => {
    const names = ["ContextRing", "TokenHeatmap", "RunScope", "AgentTree", "DotMatrix", "CostGauge", "BarRank", "ScatterField", "DonutSplit", "RunLanes", "ToolTrace", "RunLog", "EvalGrid", "DiffStrip", "Checkpoints", "VariantRace", "RunsAndCost", "DailyUsage", "StepChain", "IndexRings", "RunsThisMonth", "InvoiceSync", "NightlyBackup", "SupportQueue", "DecisionTree", "CitedAnswer", "AgentFleet", "VerifyOtp", "RiskMeter"];
    for (const name of names) {
      const { text } = css.find(({ file }) => file.endsWith(`${name}.module.css`));
      const loops = [...text.matchAll(/var\(--motion-duration-600\) \* (\d+)/g)].map((match) => Number(match[1]));
      assert.ok(loops.length > 0, `${name} moves`);
      assert.ok(loops.every((steps) => steps >= 4 && steps <= 12), `${name}: ${loops}`);
    }
  });

  test("reduced motion and paused reach every scene from the frame", () => {
    const frame = css.find(({ file }) => file === "Micrographic.module.css").text;
    assert.match(frame, /@media \(prefers-reduced-motion: reduce\) \{\s*\.root \.drawing \* \{\s*animation: none;/);
    assert.match(frame, /\.paused \.drawing \* \{\s*animation-play-state: paused;/);
    assert.doesNotMatch(css.map((entry) => entry.text).join("\n"), /:hover/, "pointing at a tile does not stop it");
  });
});
