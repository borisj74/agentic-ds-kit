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
    assert.match(source, /iterations: opts\.once \|\| resting \? 1 : Infinity/);
  });

  test("a loop with a hold plays one eased trip at a time, rests hidden, and leaves nothing behind", () => {
    const source = readFileSync(new URL("../ui/shared/travel.tsx", import.meta.url), "utf8");
    assert.equal(travel.TRAVEL_LIVE_MS, 1800);
    assert.match(source, /const resting = !opts\.once && \(opts\.hold \?\? 0\) > 0;/);
    assert.match(source, /duration: opts\.duration \?\? travelDuration\(travelLength\(route\)\)/);
    // The stagger delay only applies to the first trip.
    assert.match(source, /updateTiming\(\{ delay: 0 \}\);\s*animation\.play\(\);\s*\}, opts\.hold\);/);
    // Cleanup clears the pending rest and cancels the animation.
    assert.match(source, /return \(\) => \{\s*clearTimeout\(rest\);\s*animation\.onfinish = null;\s*animation\.cancel\(\);/);
  });

  test("dots start only once their whole route is drawn, with no stagger delay", () => {
    const source = readFileSync(new URL("../ui/AgentTree/AgentTree.tsx", import.meta.url), "utf8");
    assert.match(source, /const drawn = \(id: string\) => links\.has\(id\) && !undrawn\.has\(id\);/);
    assert.match(source, /runningPaths\(root, folded\)\.filter\(\(path\) => path\.slice\(1\)\.every\(drawn\)\)/);
    assert.match(source, /!landsOn\(node\) \|\| !drawn\(link\.id\)/);
    assert.ok(!/delay=\{/.test(source));
  });

  test("done checks wait for the dot, then draw in once through the shared stroke draw; reduced motion shows them", () => {
    const motion = readFileSync(new URL("../ui/shared/motion.module.css", import.meta.url), "utf8");
    assert.match(motion, /\.strokeWait > :not\(circle\) \{\s*stroke-dasharray: var\(--stroke-draw-length, 12\);\s*stroke-dashoffset: calc\(var\(--stroke-draw-length, 12\) \* -1\);/);
    assert.match(motion, /\.strokeDraw > :not\(circle\) \{\s*stroke-dasharray: var\(--stroke-draw-length, 12\);\s*animation: kit-stroke-draw var\(--motion-duration-300\) var\(--motion-ease-out\) both;/);
    // The cross's second line starts a beat later.
    assert.match(motion, /\.strokeDraw > :not\(circle\) ~ :not\(circle\) \{\s*animation-delay: var\(--motion-duration-100\);/);
    const body = motion.match(/@keyframes kit-stroke-draw \{([\s\S]*?)\n\}/)[1];
    assert.deepEqual([...new Set(body.match(/[a-z-]+(?=:)/g))], ["stroke-dashoffset"]);
    const reduced = motion.slice(motion.lastIndexOf("@media (prefers-reduced-motion: reduce)"));
    assert.match(reduced, /\.strokeWait > :not\(circle\),\s*\.strokeDraw > :not\(circle\) \{\s*stroke-dashoffset: 0;\s*animation: none;/);
    // AgentTree and RunLanes use the shared classes; no local copy of the draw is left.
    for (const name of ["AgentTree", "RunLanes"]) {
      const source = readFileSync(new URL(`../ui/${name}/${name}.tsx`, import.meta.url), "utf8");
      const css = readFileSync(new URL(`../ui/${name}/${name}.module.css`, import.meta.url), "utf8");
      if (name === "AgentTree") {
        assert.match(source, /classList\.add\(motion\.strokeWait\)/, name);
        assert.match(source, /classList\.replace\(motion\.strokeWait, motion\.strokeDraw\)/, name);
      } else {
        // RunLanes has no landing dot: the check draws when the step turns done.
        assert.doesNotMatch(source, /strokeWait/, name);
        assert.match(source, /classList\.add\(motion\.strokeDraw\)/, name);
      }
      assert.doesNotMatch(css, /checkWait|checkDraw|stroke-dashoffset: -12/, name);
    }
  });

  test("only done steps draw a check; dots are not rendered under reduced motion", () => {
    const tree = readFileSync(new URL("../ui/AgentTree/AgentTree.tsx", import.meta.url), "utf8");
    const lanes = readFileSync(new URL("../ui/RunLanes/RunLanes.tsx", import.meta.url), "utf8");
    assert.match(tree, /const done = node\.status === "done";/);
    assert.match(tree, /\{reduced \? null : \(/);
    assert.match(lanes, /if \(task\.status !== "done" \|\| was === undefined \|\| was === "done"\) continue;/);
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

  test("CSS: lines hide on stroke-dashoffset until drawn, take their tone, and show at once under reduced motion", () => {
    const css = readFileSync(new URL("../ui/AgentTree/AgentTree.module.css", import.meta.url), "utf8");
    assert.match(css, /\.connectors \.connectorLine \{[^}]*stroke-dasharray: 1;\s*stroke-dashoffset: 1;/);
    assert.match(css, /\.connectors \.connectorDrawn \{\s*stroke-dashoffset: 0;/);
    assert.match(css, /\.connectors \.connectorQueued \{\s*stroke: var\(--border-faint\);/);
    assert.match(css, /\.connectors \.connectorStarted \{\s*stroke: var\(--status-info-border\);/);
    assert.match(css, /\.connectors \.connectorFailed \{\s*stroke: var\(--status-danger-border\);/);
    assert.match(css, /\.item\[data-joining\] > \.row \{\s*opacity: 0;/);
    // The old mount fade on every row is gone: only joining rows move.
    assert.ok(!/@keyframes tree-(in|draw)\b|animation: tree-(in|draw)\b/.test(css));
    const reduced = css.slice(css.indexOf("@media (prefers-reduced-motion: reduce)"));
    assert.match(reduced, /\.item\[data-joining\] > \.row \{\s*opacity: 1;/);
    assert.match(reduced, /\.connectors \.connectorLine \{\s*stroke-dashoffset: 0;/);
    assert.match(reduced, /\.connectorDot \{\s*display: none;/);
  });

  test("CSS: selected and waiting outlines paint above the connector lines", () => {
    const css = readFileSync(new URL("../ui/AgentTree/AgentTree.module.css", import.meta.url), "utf8");
    const lines = Number(/\.connectors \{[^}]*z-index: (\d+);/.exec(css)?.[1]);
    const outline = Number(/\.row::after \{[^}]*z-index: (\d+);/.exec(css)?.[1]);
    assert.ok(outline > lines, `outline z ${outline} over lines z ${lines}`);
    assert.match(css, /\.flagged\.waiting::after \{\s*border-style: dashed;/);
    assert.match(css, /\.row\.selected::after \{\s*border-style: solid;/);
  });

  test("CSS: phone width (--grid-breakpoint-sm) drops the time lane and empty chevron slots", () => {
    const css = readFileSync(new URL("../ui/AgentTree/AgentTree.module.css", import.meta.url), "utf8");
    const narrow = css.slice(css.indexOf("/* Phone width (Paper UZV-0)"));
    assert.match(narrow, /\.row \{\s*grid-template-columns: minmax\(0, 1fr\) var\(--tree-status\) var\(--tree-cost\);/);
    assert.match(narrow, /\.timeHead,\s*\.time \{\s*display: none;/);
    assert.match(narrow, /\.toggleSlot:empty \{\s*display: none;/);
  });

  test("rails drop from the parent's icon when there is no chevron, and branches run to the child's icon", () => {
    const source = readFileSync(new URL("../ui/AgentTree/AgentTree.tsx", import.meta.url), "utf8");
    assert.match(source, /isRoot \|\| !hasChevron\(ownToggle\) \? centreX\(own\) : centreX\(ownToggle\)/);
    assert.match(source, /> 0 && chevron !== null/);
  });
});

describe("AgentTree row join", () => {
  test("rows join in tree order, root first; folded branches are not entered", () => {
    assert.deepEqual(logic.treeOrder(tree), ["root", "r", "scan", "b", "api", "ui", "docs", "t"]);
    assert.deepEqual(logic.treeOrder(tree, new Set(["b"])), ["root", "r", "scan", "b", "t"]);
  });

  test("a rail draws at 520px/s, kept between 100ms and 260ms", () => {
    assert.equal(logic.railDuration(52), 100);
    assert.equal(logic.railDuration(104), 200);
    assert.equal(logic.railDuration(1000), 260);
  });

  test("line tones per segment: each child's rail segment and branch take its own state", () => {
    const tones = logic.linkTones({
      id: "root",
      name: "root",
      status: "running",
      children: [
        { id: "a", name: "a", status: "queued" },
        { id: "f", name: "f", status: "failed" },
        { id: "d", name: "d", status: "done" },
        { id: "q", name: "q", status: "queued" },
      ],
    });
    assert.deepEqual(tones.get("a"), { rail: "queued", branch: "queued" });
    // A failed child's rail segment is the error colour, even with a started sibling below it.
    assert.deepEqual(tones.get("f"), { rail: "failed", branch: "failed" });
    assert.deepEqual(tones.get("d"), { rail: "started", branch: "started" });
    assert.deepEqual(tones.get("q"), { rail: "queued", branch: "queued" });
  });

  test("a failed child's rail segment renders with the error colour class", () => {
    const source = readFileSync(new URL("../ui/AgentTree/AgentTree.tsx", import.meta.url), "utf8");
    assert.match(source, /failed: styles\.connectorFailed/);
    assert.match(source, /data-part="rail" className=\{cx\(styles\.connectorLine, TONE\[tone\.rail\]/);
    const css = readFileSync(new URL("../ui/AgentTree/AgentTree.module.css", import.meta.url), "utf8");
    assert.match(css, /\.connectors \.connectorFailed \{\s*stroke: var\(--status-danger-border\);/);
  });

  test("colour changes crossfade on a motion token, off under reduced motion", () => {
    const css = readFileSync(new URL("../ui/AgentTree/AgentTree.module.css", import.meta.url), "utf8");
    assert.match(css, /\.connectors \.connectorLine \{[^}]*transition: stroke var\(--motion-duration-400\) var\(--motion-ease-out\);/);
    const reduced = css.slice(css.indexOf("@media (prefers-reduced-motion: reduce)"));
    assert.match(reduced, /\.connectors \.connectorLine \{\s*stroke-dashoffset: 0;\s*transition: none;/);
  });

  test("a child's rail segment starts where the sibling above turns off", () => {
    const d = logic.linkPaths({ id: "b", x: 16, top: 40, from: 68, y: 116, end: 28, icon: 40 }, 8);
    assert.equal(d.rail, "M 16 68 V 108");
    assert.ok(d.whole.startsWith("M 16 40 V 108"));
  });

  test("each row: space opens on --motion-duration-400 ease-out, rail then branch draw, then the kit blur-rise", () => {
    const source = readFileSync(new URL("../ui/AgentTree/AgentTree.tsx", import.meta.url), "utf8");
    const join = source.slice(source.indexOf("async function joinRow"), source.indexOf("interface JoinState"));
    const at = (text) => {
      const index = join.indexOf(text);
      assert.ok(index >= 0, text);
      return index;
    };
    const open = at('{ height: "0px"');
    const rail = at('for (const part of ["rail", "branch"])');
    const drawn = at("onDrawn(id);\n  if (!alive()) return;");
    const rise = at("--motion-enter-blur");
    assert.ok(open < rail && rail < drawn && drawn < rise);
    assert.match(join, /duration: msOf\(body, "--motion-duration-400"\), easing: ease/);
    assert.match(join, /tokenOf\(body, "--motion-ease-out", "ease-out"\)/);
    assert.match(join, /duration: railDuration\(path\.getTotalLength\(\)\)/);
    assert.match(join, /duration: msOf\(body, "--motion-enter-duration"\), easing: tokenOf\(body, "--motion-enter-easing"/);
  });

  test("the next row waits for the one before it; first load plays every shown row, then only new rows", () => {
    const source = readFileSync(new URL("../ui/AgentTree/AgentTree.tsx", import.meta.url), "utf8");
    assert.match(source, /while \(queue\.current\.length && alive\.current\) \{\s*await joinRow\(/);
    assert.match(source, /const fresh = treeOrder\(root\)\.filter\(\(id\) => !prev\.seen\.has\(id\)\);/);
    assert.match(source, /undrawn: new Set\(\[\.\.\.prev\.undrawn, \.\.\.fresh\.filter\(\(id\) => shown\.has\(id\)\)\]\)/);
    assert.match(source, /return reduced \? new Set\(\) : join\.undrawn;/);
  });

  test("first server render: every row is already in its wait state, so none shows and then hides", () => {
    const out = renderToStaticMarkup(React.createElement(AgentTree, { root: tree }));
    const items = out.match(/<li\b[^>]*>/g) ?? [];
    assert.equal(items.length, logic.treeOrder(tree).length);
    for (const item of items) assert.match(item, /data-join-wait=""/, item);
    // Folded rows aren't rendered, so only shown rows wait.
    const folded = renderToStaticMarkup(React.createElement(AgentTree, { root: tree, folded: ["b"] }));
    assert.equal((folded.match(/data-join-wait=""/g) ?? []).length, logic.treeOrder(tree, new Set(["b"])).length);
    // The client never hides a row itself: it only takes rows out of the wait state.
    const source = readFileSync(new URL("../ui/AgentTree/AgentTree.tsx", import.meta.url), "utf8");
    assert.ok(!/setAttribute\("data-join-wait"/.test(source));
    assert.match(source, /data-join-wait=\{ctx\.waiting\.has\(node\.id\) \? "" : undefined\}/);
    assert.match(source, /useState<JoinState>\(\(\) => \(root \? nextJoin\(root, folded, sig, NO_JOIN\) : NO_JOIN\)\)/);
  });

  test("the wait state hides rows only where scripts run and motion is welcome; otherwise rows show at once", () => {
    const css = readFileSync(new URL("../ui/AgentTree/AgentTree.module.css", import.meta.url), "utf8");
    assert.match(css, /@media \(scripting: enabled\) and \(prefers-reduced-motion: no-preference\) \{\s*\.item\[data-join-wait\] \{\s*display: none;\s*\}\s*\}/);
    // No other rule hides a waiting row.
    assert.equal((css.match(/data-join-wait/g) ?? []).length, 1);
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

  test("only handoffs into running work get a dot: a fixed trip with a hidden rest; the rest stay still", () => {
    const source = readFileSync(new URL("../ui/RunLanes/RunLanes.tsx", import.meta.url), "utf8");
    const dot = source.slice(source.indexOf("function EdgeDot"), source.indexOf("\n}\n", source.indexOf("function EdgeDot")));
    assert.match(dot, /if \(edge\.target\.status !== "running"\) return null;/);
    assert.match(dot, /<TravelDot className=\{styles\.travelDot\} points=\{edge\.route\} delay=\{delay\} duration=\{TRAVEL_LIVE_MS\} hold=\{hold\} \/>/);
    assert.doesNotMatch(dot, /once/);
    assert.match(source, /setHold\(msOf\(board, "--motion-duration-400"\)\)/);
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
    assert.ok(contract.a11y.requirements.some((line) => line.startsWith("connectors draw in and one dot loops on each handoff into running work")));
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
