/**
 * Connector motion on AgentTree and RunLanes: running paths, the travelling dot's route and pace,
 * draw-in markup, and reduced-motion CSS. Runs against the built kit (dist); CSS imports are stubbed.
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

const tree = {
  id: "root",
  name: "Ship v2 billing",
  status: "running",
  children: [
    { id: "r", name: "Research", status: "done", children: [{ id: "scan", name: "scan-codebase", status: "done" }] },
    {
      id: "b",
      name: "Build",
      status: "running",
      children: [
        { id: "api", name: "write-api", status: "running" },
        { id: "ui", name: "write-ui", status: "running" },
        { id: "docs", name: "write-docs", status: "queued" },
      ],
    },
    { id: "t", name: "test", status: "queued" },
  ],
};

let React;
let renderToStaticMarkup;
let logic;
let travel;
let AgentTree;
let RunLanes;

before(async () => {
  React = await import("react");
  ({ renderToStaticMarkup } = await import("react-dom/server"));
  logic = await import("../dist/ui/AgentTree/agentTree.logic.js");
  travel = await import("../dist/ui/shared/travel.js");
  ({ AgentTree } = await import("../dist/ui/AgentTree/AgentTree.js"));
  ({ RunLanes } = await import("../dist/ui/RunLanes/RunLanes.js"));
});

describe("AgentTree running paths", () => {
  test("one path per running leaf, root first", () => {
    assert.deepEqual(logic.runningPaths(tree), [
      ["root", "b", "api"],
      ["root", "b", "ui"],
    ]);
  });

  test("a folded branch ends the path once, at the folded row", () => {
    assert.deepEqual(logic.runningPaths(tree, new Set(["b"])), [["root", "b"]]);
  });

  test("a running branch with no running child is the leaf; a root running alone has no path", () => {
    const branch = { id: "x", name: "x", status: "running", children: [{ id: "y", name: "y", status: "running", children: [{ id: "z", name: "z", status: "queued" }] }] };
    assert.deepEqual(logic.runningPaths(branch), [["x", "y"]]);
    assert.deepEqual(logic.runningPaths({ id: "solo", name: "solo", status: "running" }), []);
  });

  test("no dot once done", () => {
    const done = { ...tree, status: "done", children: tree.children.map((child) => ({ ...child, status: "done", children: undefined })) };
    assert.deepEqual(logic.runningPaths(done), []);
  });

  test("tint goes to every node on a running path, root left out", () => {
    assert.deepEqual([...logic.onRunningPath(logic.runningPaths(tree))].sort(), ["api", "b", "ui"]);
  });
});

describe("travelling dot", () => {
  test("170px/s, kept between 1.8s and 3.4s", () => {
    assert.equal(travel.travelDuration(10), 1800);
    assert.equal(travel.travelDuration(425), 2500);
    assert.equal(travel.travelDuration(5000), 3400);
  });

  test("keyframes move by transform at an even pace and fade on opacity", () => {
    const frames = travel.travelKeyframes([
      [0, 0],
      [0, 30],
      [10, 30],
    ]);
    const moves = frames.filter((frame) => frame.transform);
    assert.deepEqual(
      moves.map((frame) => frame.offset),
      [0, 0.75, 1],
    );
    assert.equal(moves[1].transform, "translate(0px, 30px)");
    for (const frame of frames) assert.deepEqual(Object.keys(frame).filter((key) => key !== "offset" && key !== "transform" && key !== "opacity"), []);
    assert.deepEqual(
      frames.filter((frame) => "opacity" in frame).map((frame) => [frame.offset, frame.opacity]),
      [
        [0, 0],
        [0.1, 1],
        [0.9, 1],
        [1, 0],
      ],
    );
  });

  test("a path with no length has no keyframes", () => {
    assert.deepEqual(travel.travelKeyframes([[4, 4]]), []);
  });
});

describe("AgentTree connectors render", () => {
  const html = () => renderToStaticMarkup(React.createElement(AgentTree, { root: tree }));

  test("every child has a rail in and a branch tick; the root has none", () => {
    const out = html();
    for (const id of ["r", "scan", "b", "api", "ui", "docs", "t"]) {
      assert.ok(out.includes(`data-tree-rail-of="${id}"`), `rail ${id}`);
      assert.ok(out.includes(`data-tree-tick-of="${id}"`), `tick ${id}`);
    }
    assert.ok(!out.includes('data-tree-rail-of="root"'));
  });

  test("connectors are aria-hidden and the dot is not in the server markup", () => {
    const out = html();
    assert.ok(!/data-tree-(rail|tick)-of="[^"]*"(?![^>]*aria-hidden="true")/.test(out));
    assert.ok(!/<circle[^>]*r="3"/.test(out));
  });

  test("status keeps its text, so running and done read without the motion", () => {
    const out = html();
    assert.ok(out.includes(">Running<"));
    assert.ok(out.includes(">Done<"));
    assert.ok(out.includes(">Queued<"));
  });

  test("CSS: transform and opacity only, motion tokens, off under reduced motion", () => {
    const css = readFileSync(new URL("../ui/AgentTree/AgentTree.module.css", import.meta.url), "utf8");
    for (const name of ["tree-rail", "tree-branch"]) {
      const body = css.match(new RegExp(`@keyframes ${name} \\{([\\s\\S]*?)\\n\\}`))[1];
      assert.deepEqual([...new Set(body.match(/[a-z-]+(?=:)/g))], ["transform"], name);
    }
    assert.match(css, /animation: tree-rail var\(--motion-duration-300\) var\(--motion-ease-out\)/);
    assert.match(css, /animation: tree-branch var\(--motion-duration-150\) var\(--motion-ease-out\)/);
    assert.match(css, /transition: opacity var\(--motion-duration-400\)/);
    const reduced = css.slice(css.indexOf("@media (prefers-reduced-motion: reduce)"));
    assert.match(reduced, /\.rail\.drawn,\s*\.tick\.drawn \{\s*animation: none;/);
    assert.match(reduced, /\.dots \{\s*display: none;/);
  });
});

describe("RunLanes connectors", () => {
  test("CSS: draw-in on stroke-dashoffset, tint crossfade, off under reduced motion", () => {
    const css = readFileSync(new URL("../ui/RunLanes/RunLanes.module.css", import.meta.url), "utf8");
    assert.match(css, /@keyframes run-draw \{\s*from \{\s*stroke-dashoffset: 1;/);
    assert.match(css, /animation: run-draw var\(--motion-duration-300\) var\(--motion-ease-out\)/);
    assert.match(css, /transition: opacity var\(--motion-duration-400\)/);
    const reduced = css.slice(css.indexOf("@media (prefers-reduced-motion: reduce)"));
    assert.match(reduced, /animation: none;/);
    assert.match(reduced, /\.travelDot \{\s*display: none;/);
  });

  test("planned handoffs keep their dashes: only started lines get a unit pathLength", () => {
    const source = readFileSync(new URL("../ui/RunLanes/RunLanes.tsx", import.meta.url), "utf8");
    assert.match(source, /pathLength=\{edge\.tone === "planned" \? undefined : 1\}/);
    assert.match(source, /edge\.tone === "active" && !reduced \? <TravelDot/);
  });

  test("still renders on the server with no dot", () => {
    const out = renderToStaticMarkup(
      React.createElement(RunLanes, {
        agents: [{ id: "a", name: "A" }],
        tasks: [{ id: "t", agentId: "a", title: "Do it", status: "running" }],
      }),
    );
    assert.ok(out.includes("Do it"));
    assert.ok(!/<circle[^>]*r="3"/.test(out));
  });

  test("contract says what moves", () => {
    const contract = JSON.parse(readFileSync(new URL("../contracts/runlanes.json", import.meta.url), "utf8"));
    assert.ok(contract.a11y.requirements.some((line) => line.startsWith("connectors draw in and the active dot moves, off under prefers-reduced-motion")));
  });
});
