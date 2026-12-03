/**
 * TerminalStream: rows, status words, folding, the rendered-line cap, actions and the contract.
 * Server-rendered against the built kit (dist), so the first render is what these check.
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
let TerminalStream;
let logic;
let DEFAULT_KIT_LABELS;
let KitLabelsProvider;

before(async () => {
  const React = await import("react");
  h = React.createElement;
  ({ renderToStaticMarkup: render } = await import("react-dom/server"));
  ({ TerminalStream } = await import("../dist/ui/TerminalStream/TerminalStream.js"));
  logic = await import("../dist/ui/TerminalStream/terminalStream.logic.js");
  ({ DEFAULT_KIT_LABELS, KitLabelsProvider } = await import("../dist/ui/shared/labels.js"));
});

/** The newest lines a folded log renders (FOLDED_RENDER_CAP in terminalStream.logic.ts). */
const CAP = 200;
const lines = (n, prefix = "line") => Array.from({ length: n }, (_, i) => `${prefix} ${i + 1}`);

const COMMANDS = [
  { id: "a", command: "npm ci", status: "done", duration: "4.1s", output: ["added 812 packages"] },
  { id: "b", command: "npm test", status: "failed", exitCode: 1, duration: "1.9s", output: lines(30) },
  { id: "c", command: "npm run build", status: "running", output: lines(3) },
  { id: "d", command: "npm run deploy", status: "queued" },
  { id: "e", command: "npm run e2e", status: "stopped", duration: "6.3s" },
];

describe("TerminalStream", () => {
  test("one row per command, in a Card named Terminal, with every status in words", () => {
    const html = render(h(TerminalStream, { commands: COMMANDS }));
    assert.match(html, /<ul[^>]*aria-label="Terminal"/);
    assert.equal((html.match(/<li /g) ?? []).length, 5);
    for (const word of ["Done", "Failed", "Running…", "Queued", "Stopped"]) assert.ok(html.includes(word), word);
    assert.match(html, /Exit 1/);
  });

  test("the prompt is aria-hidden and the command is the region name", () => {
    const html = render(h(TerminalStream, { commands: COMMANDS.slice(0, 1), prompt: "›" }));
    assert.match(html, /<span[^>]*aria-hidden="true"[^>]*>› <\/span>npm ci/);
    const id = html.match(/<code[^>]*id="([^"]+-command)"/)[1];
    assert.match(html, new RegExp(`<pre[^>]*role="region"[^>]*aria-labelledby="${id}"`));
  });

  test("output past foldAfter folds behind Show all N lines", () => {
    const html = render(h(TerminalStream, { commands: [COMMANDS[1]] }));
    assert.match(html, /data-folded=""/);
    assert.match(html, /Show all 30 lines/);
    assert.match(html, /aria-expanded="false"/);
    const short = render(h(TerminalStream, { commands: [COMMANDS[1]], foldAfter: 40 }));
    assert.doesNotMatch(short, /data-folded|Show all/);
  });

  test("a folded log renders only its newest lines; copy text keeps them all", () => {
    const long = { id: "x", command: "tail", status: "done", output: lines(CAP + 50) };
    const html = render(h(TerminalStream, { commands: [long] }));
    assert.doesNotMatch(html, />line 50</);
    assert.match(html, />line 51</);
    assert.match(html, new RegExp(`>line ${CAP + 50}<`));
    assert.equal(logic.outputText(long).split("\n").length, CAP + 50);
  });

  test("Stop shows on running commands only, and only with onStop", () => {
    const withStop = render(h(TerminalStream, { commands: COMMANDS, onStop: () => {} }));
    assert.equal((withStop.match(/aria-label="Stop"/g) ?? []).length, 1);
    const without = render(h(TerminalStream, { commands: COMMANDS }));
    assert.doesNotMatch(without, /aria-label="Stop"/);
  });

  test("copy buttons: command on every row, output only where there is output", () => {
    const html = render(h(TerminalStream, { commands: COMMANDS }));
    assert.equal((html.match(/aria-label="Copy command"/g) ?? []).length, 5);
    assert.equal((html.match(/aria-label="Copy output"/g) ?? []).length, 3);
  });

  test("first render announces nothing", () => {
    const html = render(h(TerminalStream, { commands: COMMANDS }));
    assert.match(html, /<p[^>]*aria-live="polite"[^>]*><\/p>/);
  });

  test("labels come from KitLabelsProvider", () => {
    const html = render(
      h(KitLabelsProvider, { labels: { terminal: "Konsole", showAllLines: (n) => `Alle ${n} Zeilen` } }, h(TerminalStream, { commands: [COMMANDS[1]] })),
    );
    assert.match(html, /aria-label="Konsole"/);
    assert.match(html, /Alle 30 Zeilen/);
  });
});

describe("terminalStream.logic", () => {
  test("folds, atFoot, cssLength, elapsed", () => {
    assert.equal(logic.folds(12, 12), false);
    assert.equal(logic.folds(13, 12), true);
    assert.equal(logic.folds(13, 0), false);
    assert.equal(logic.atFoot({ scrollHeight: 500, scrollTop: 299, clientHeight: 200 }), true);
    assert.equal(logic.atFoot({ scrollHeight: 500, scrollTop: 200, clientHeight: 200 }), false);
    assert.equal(logic.atFoot({ scrollHeight: 500, scrollTop: 280, clientHeight: 200 }, 24), true, "within one line");
    assert.equal(logic.atFoot({ scrollHeight: 500, scrollTop: 270, clientHeight: 200 }, 24), false);
    assert.equal(logic.cssLength(320), "320px");
    assert.equal(logic.cssLength("20rem"), "20rem");
    assert.equal(logic.elapsed(2500, 0), "2.5s");
  });
});

describe("KitLabels and contract", () => {
  test("the new keys have English defaults", () => {
    assert.equal(DEFAULT_KIT_LABELS.terminal, "Terminal");
    assert.equal(DEFAULT_KIT_LABELS.showAllLines(48), "Show all 48 lines");
    assert.equal(DEFAULT_KIT_LABELS.exitCode(2), "Exit 2");
    for (const key of ["copyCommand", "copyOutput", "showLess", "queued", "stopped"]) assert.equal(typeof DEFAULT_KIT_LABELS[key], "string");
  });

  test("status is a closed enum of five", () => {
    const contract = JSON.parse(readFileSync(new URL("../contracts/terminalstream.json", import.meta.url), "utf8"));
    assert.deepEqual(contract.props.status.values, ["queued", "running", "done", "failed", "stopped"]);
  });
});
