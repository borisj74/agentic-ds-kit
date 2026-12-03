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

  test("a done tree has no running path, so no looping dot", () => {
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

describe("AgentTree connector geometry", () => {
  const link = { id: "c", x: 16, top: 40, y: 76, end: 56 };

  test("the rail drops from the parent, then turns on a rounded corner into the child", () => {
    const d = logic.linkPaths(link, 8);
    assert.equal(d.rail, "M 16 40 V 68");
    assert.equal(d.branch, "M 16 68 Q 16 76 24 76 H 56");
    assert.equal(d.whole, "M 16 40 V 68 Q 16 76 24 76 H 56");
  });

  test("the turn stays inside a short link", () => {
    assert.equal(logic.turnOf({ ...link, end: 20 }, 8), 4);
    assert.equal(logic.turnOf({ ...link, y: 43 }, 8), 3);
  });

  test("the dot's route follows rails, rounded turns and branches, down to the running node", () => {
    const links = new Map([
      ["b", { id: "b", x: 16, top: 40, y: 76, end: 28 }],
      ["api", { id: "api", x: 36, top: 92, y: 116, end: 56 }],
    ]);
    const points = logic.routeOf(["root", "b", "api"], links, 8);
    assert.deepEqual(points[0], [16, 40]);
    assert.deepEqual(points[1], [16, 68]);
    assert.deepEqual(points[5], [24, 76]);
    // Along b's branch to api's rail, then down it.
    assert.deepEqual(points[6], [36, 76]);
    assert.deepEqual(points[7], [36, 92]);
    assert.deepEqual(points.at(-1), [56, 116]);
    // Turn samples sit between the corner's ends.
    for (const [x, y] of points.slice(2, 5)) assert.ok(x > 16 && x < 24 && y > 68 && y < 76);
  });

  test("a missing link gives no route", () => {
    assert.deepEqual(logic.routeOf(["root", "gone"], new Map(), 8), []);
  });
});

describe("dots on every started path", () => {
  test("done, failed and waiting steps get a landing dot; running loops instead; queued has none", () => {
    const at = (status) => logic.landsOn({ id: status, name: status, status });
    assert.equal(at("done"), true);
    assert.equal(at("failed"), true);
    assert.equal(at("waiting"), true);
    assert.equal(at("running"), false);
    assert.equal(at("queued"), false);
  });

  test("a landing route runs down the rail, round the turn and ends on the step's icon", () => {
    const link = { id: "scan", x: 16, top: 40, y: 76, end: 28, icon: 40 };
    const points = logic.landingRouteOf(link, 8);
    assert.deepEqual(points[0], [16, 40]);
    assert.deepEqual(points[1], [16, 68]);
    assert.deepEqual(points.at(-2), [24, 76]);
    assert.deepEqual(points.at(-1), [40, 76]);
    for (const [x, y] of points.slice(2, 5)) assert.ok(x > 16 && x < 24 && y > 68 && y < 76);
  });

  test("a landing trip runs once and is keyed to the status, so it plays again only when the status changes", () => {
    const source = readFileSync(new URL("../ui/shared/travel.tsx", import.meta.url), "utf8");
    assert.match(source, /`once:\$\{options\.playKey \?\? ""\}/);
    assert.match(source, /iterations: opts\.once \? 1 : Infinity/);
  });

  test("dots start one after another, a --motion-duration-150 step apart", () => {
    const tree = readFileSync(new URL("../ui/AgentTree/AgentTree.tsx", import.meta.url), "utf8");
    const lanes = readFileSync(new URL("../ui/RunLanes/RunLanes.tsx", import.meta.url), "utf8");
    assert.match(tree, /stagger: msOf\(body, "--motion-duration-150"\)/);
    assert.equal((tree.match(/delay=\{order\.get\([a-z.]+\)! \* stagger\}/g) ?? []).length, 2);
    assert.match(lanes, /msOf\(board, "--motion-duration-150"\)/);
    assert.match(lanes, /<EdgeDot edge=\{edge\} delay=\{index \* stagger\}/);
  });

  test("done checks wait for the dot, then draw in once; reduced motion shows them", () => {
    for (const [file, name] of [
      ["../ui/AgentTree/AgentTree.module.css", "tree-check"],
      ["../ui/RunLanes/RunLanes.module.css", "run-check"],
    ]) {
      const css = readFileSync(new URL(file, import.meta.url), "utf8");
      assert.match(css, /\.checkWait > :last-child \{\s*stroke-dasharray: 12;\s*stroke-dashoffset: -12;/, file);
      assert.match(css, new RegExp(`\\.checkDraw > :last-child \\{\\s*stroke-dasharray: 12;\\s*animation: ${name} var\\(--motion-duration-300\\) var\\(--motion-ease-out\\) both;`), file);
      const body = css.match(new RegExp(`@keyframes ${name} \\{([\\s\\S]*?)\\n\\}`))[1];
      assert.deepEqual([...new Set(body.match(/[a-z-]+(?=:)/g))], ["stroke-dashoffset"], file);
      const reduced = css.slice(css.indexOf("@media (prefers-reduced-motion: reduce)"));
      assert.match(reduced, /\.checkWait > :last-child,\s*\.checkDraw > :last-child \{\s*stroke-dashoffset: 0;\s*animation: none;/, file);
    }
  });

  test("only done steps draw a check; dots are not rendered under reduced motion", () => {
    const tree = readFileSync(new URL("../ui/AgentTree/AgentTree.tsx", import.meta.url), "utf8");
    const lanes = readFileSync(new URL("../ui/RunLanes/RunLanes.tsx", import.meta.url), "utf8");
    assert.match(tree, /const done = node\.status === "done";/);
    assert.match(tree, /\{reduced \? null : \(/);
    assert.match(lanes, /status === "done" \? board\(\)/);
    assert.match(lanes, /\{reduced \? null : <EdgeDot/);
  });
});

describe("AgentTree connectors render", () => {
  const html = () => renderToStaticMarkup(React.createElement(AgentTree, { root: tree }));

  test("every row has an aria-hidden anchor and chevron slot to measure from", () => {
    const out = html();
    for (const id of ["root", "r", "scan", "b", "api", "ui", "docs", "t"]) {
      assert.match(out, new RegExp(`data-tree-anchor="${id}" aria-hidden="true"`), id);
      assert.ok(out.includes(`data-tree-toggle="${id}"`), id);
    }
  });

  test("connectors and the dot are drawn after layout, not in the server markup", () => {
    const out = html();
    assert.ok(!/<circle[^>]*r="3"/.test(out));
    assert.ok(!out.includes("pathLength"));
  });

  test("status keeps its text, so running and done read without the motion", () => {
    const out = html();
    assert.ok(out.includes(">Running<"));
    assert.ok(out.includes(">Done<"));
    assert.ok(out.includes(">Queued<"));
  });

  test("CSS: stroke-dashoffset draw-in, soft tint, motion tokens, off under reduced motion", () => {
    const css = readFileSync(new URL("../ui/AgentTree/AgentTree.module.css", import.meta.url), "utf8");
    const body = css.match(/@keyframes tree-draw \{([\s\S]*?)\n\}/)[1];
    assert.deepEqual([...new Set(body.match(/[a-z-]+(?=:)/g))], ["stroke-dashoffset"]);
    assert.match(css, /\.connectorRail\.connectorDrawn \{\s*animation: tree-draw var\(--motion-duration-300\) var\(--motion-ease-out\)/);
    assert.match(css, /\.connectorBranch\.connectorDrawn \{\s*animation: tree-draw var\(--motion-duration-150\) var\(--motion-ease-out\) var\(--motion-duration-300\)/);
    assert.match(css, /\.connectorTint \{\s*stroke: var\(--status-info-border\);/);
    assert.match(css, /\.connectorTint\.connectorOnPath \{\s*opacity: 1;\s*animation: tree-draw var\(--motion-duration-400\)/);
    const reduced = css.slice(css.indexOf("@media (prefers-reduced-motion: reduce)"));
    assert.match(reduced, /\.connectorRail\.connectorDrawn,\s*\.connectors \.connectorBranch\.connectorDrawn,\s*\.connectors \.connectorTint\.connectorOnPath \{\s*animation: none;/);
    assert.match(reduced, /\.connectorDot \{\s*display: none;/);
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

  test("a running handoff takes the soft tint and draws it along the line, like AgentTree", () => {
    const css = readFileSync(new URL("../ui/RunLanes/RunLanes.module.css", import.meta.url), "utf8");
    assert.match(css, /\.active \.edgeTint \{\s*stroke: var\(--status-info-border\);\s*animation: run-draw var\(--motion-duration-400\) var\(--motion-ease-out\) both;/);
    // Leaving the running path, the tint fades out on opacity.
    assert.match(css, /\.edgeTint \{\s*stroke: currentColor;\s*opacity: 0;\s*transition: opacity var\(--motion-duration-400\)/);
  });

  test("planned handoffs keep their dashes: only started lines get a unit pathLength", () => {
    const source = readFileSync(new URL("../ui/RunLanes/RunLanes.tsx", import.meta.url), "utf8");
    assert.match(source, /pathLength=\{edge\.tone === "planned" \? undefined : 1\}/);
  });

  test("pending handoffs get no dot; running ones loop; the rest land once", () => {
    const source = readFileSync(new URL("../ui/RunLanes/RunLanes.tsx", import.meta.url), "utf8");
    const dot = source.slice(source.indexOf("function EdgeDot"), source.indexOf("\n}\n", source.indexOf("function EdgeDot")));
    assert.match(dot, /if \(status === "pending"\) return null;/);
    assert.match(dot, /if \(status === "running"\) return <TravelDot className=\{styles\.travelDot\} points=\{edge\.route\} delay=\{delay\} \/>;/);
    assert.match(dot, /points=\{icon \? \[\.\.\.edge\.route, icon\] : edge\.route\}\s*once/);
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

describe("connector CSS stays on the connector svg", () => {
  /** Top-level and @media rules as [selector list, declarations]; keyframes are left out. */
  function rulesOf(css) {
    const rules = [];
    const clean = css.replace(/\/\*[\s\S]*?\*\//g, "").replace(/@keyframes[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, "");
    const re = /([^{}]+)\{([^{}]*)\}/g;
    let match;
    while ((match = re.exec(clean))) {
      const selector = match[1].replace(/@media[^{]*\{/g, "").trim();
      if (selector) rules.push([selector, match[2]]);
    }
    return rules;
  }

  for (const file of ["../ui/AgentTree/AgentTree.module.css", "../ui/RunLanes/RunLanes.module.css"]) {
    const css = readFileSync(new URL(file, import.meta.url), "utf8");
    const rules = rulesOf(css);

    test(`${file}: no selector names svg, path, circle, line, polyline or g`, () => {
      for (const [selector] of rules) {
        assert.ok(!/(^|[\s>+~,(])(svg|path|circle|line|polyline|g)(?=$|[\s.:>+~,\[)#])/.test(selector), selector);
      }
    });

    test(`${file}: every stroke rule is scoped to .connectors, or to a done check the dot has landed on`, () => {
      const strokeRules = rules.filter(([, body]) => /(^|;|\s)stroke(-[a-z]+)?\s*:/.test(body));
      assert.ok(strokeRules.length > 0);
      for (const [selector] of strokeRules) {
        for (const part of selector.split(",")) {
          // The check classes are only ever set by the landing dot, on a CircleCheck, and touch only its check path.
          if (/^\.check(Wait|Draw) > :last-child$/.test(part.trim())) continue;
          assert.match(part.trim(), /^\.connectors\s+\./, part.trim());
        }
      }
    });
  }

  test("AgentTree connector paths only use connector* classes, so no row class can style them (or leak into icons)", () => {
    const source = readFileSync(new URL("../ui/AgentTree/AgentTree.tsx", import.meta.url), "utf8");
    const connector = source.slice(source.indexOf("<svg className={styles.connectors}"), source.indexOf("</svg>"));
    // Classes on the svg's own elements; the check classes go on the row's icon, through the landing dot.
    const used = [...connector.matchAll(/className=\{(?:cx\()?([^}]*)\}/g)].flatMap((m) => [...m[1].matchAll(/styles\.([A-Za-z]+)/g)].map((n) => n[1]));
    assert.ok(used.length > 0);
    for (const name of used) assert.match(name, /^connector/, name);
  });
});
