/**
 * Component motion: state-driven, with the rest markup unchanged. Badge crossfades its text on a real
 * change through kit BlurCrossfade; a resting Badge stays plain. Runs against the built kit (dist).
 */
import assert from "node:assert/strict";
import { register } from "node:module";
import { after, before, describe, test } from "node:test";

register(
  "data:text/javascript," +
    encodeURIComponent(`
export async function load(url, context, next) {
  if (url.endsWith(".css")) return { format: "module", source: "", shortCircuit: true };
  return next(url, context);
}`),
);

let JSDOM = null;
try {
  ({ JSDOM } = await import("jsdom"));
} catch {
  JSDOM = null;
}
const skip = JSDOM ? false : "jsdom is not installed";

let dom;
let h;
let act;
let createRoot;
let renderToStaticMarkup;
let Badge;
let ToolCallCard;
let AgentPlan;
let formatElapsed;
let Chat;
let Skeleton;
let ThinkingAnimation;
let Progress;
let Tabs;
let ApprovalCard;
let NotificationStack;
let DoneCheck;
let AgentTrail;
let AgentFleet;
let AgentOverview;
let SetupGuide;
let RunningNow;
let AgentMonitor;
const mounted = [];

before(async () => {
  const React = await import("react");
  h = React.createElement;
  act = React.act;
  ({ renderToStaticMarkup } = await import("react-dom/server"));
  ({ Badge } = await import("../dist/ui/Badge/Badge.js"));
  ({ ToolCallCard } = await import("../dist/ui/ToolCallCard/ToolCallCard.js"));
  ({ AgentPlan } = await import("../dist/ui/AgentPlan/AgentPlan.js"));
  ({ formatElapsed } = await import("../dist/ui/AgentPlan/useStepTimes.js"));
  ({ Chat } = await import("../dist/ui/Chat/Chat.js"));
  ({ Skeleton } = await import("../dist/ui/Skeleton/Skeleton.js"));
  ({ ThinkingAnimation } = await import("../dist/ui/ThinkingAnimation/ThinkingAnimation.js"));
  ({ Progress } = await import("../dist/ui/Progress/Progress.js"));
  ({ Tabs } = await import("../dist/ui/Tabs/Tabs.js"));
  ({ ApprovalCard } = await import("../dist/ui/ApprovalCard/ApprovalCard.js"));
  ({ NotificationStack } = await import("../dist/ui/NotificationStack/NotificationStack.js"));
  ({ DoneCheck } = await import("../dist/ui/DoneCheck/DoneCheck.js"));
  ({ AgentTrail } = await import("../dist/ui/AgentTrail/AgentTrail.js"));
  ({ AgentFleet } = await import("../dist/ui/AgentFleet/AgentFleet.js"));
  ({ AgentOverview } = await import("../dist/ui/AgentOverview/AgentOverview.js"));
  ({ SetupGuide } = await import("../dist/ui/SetupGuide/SetupGuide.js"));
  ({ RunningNow } = await import("../dist/ui/RunningNow/RunningNow.js"));
  ({ AgentMonitor } = await import("../dist/ui/AgentMonitor/AgentMonitor.js"));
  if (skip) return;
  dom = new JSDOM("<!doctype html><html><body></body></html>", { pretendToBeVisual: true, url: "http://localhost/" });
  const { window } = dom;
  for (const [key, value] of Object.entries({
    window,
    document: window.document,
    navigator: window.navigator,
    HTMLElement: window.HTMLElement,
    Node: window.Node,
    Element: window.Element,
    Event: window.Event,
    KeyboardEvent: window.KeyboardEvent,
    MouseEvent: window.MouseEvent,
    getComputedStyle: window.getComputedStyle.bind(window),
  })) {
    Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
  }
  // A real exit timing, so exit tests have to wait for it.
  window.document.documentElement.style.setProperty("--motion-exit-duration", "60ms");
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  ({ createRoot } = await import("react-dom/client"));
});

after(async () => {
  if (skip) return;
  while (mounted.length) {
    const root = mounted.pop();
    await act(async () => root.unmount());
  }
  dom.window.close();
});

const mountedRoot = () => mounted[mounted.length - 1];

async function mount(element) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  mounted.push(root);
  await act(async () => root.render(element));
  return container;
}

describe("Badge crossfade", () => {
  test("a resting badge is plain markup, with no crossfade layers", () => {
    const html = renderToStaticMarkup(h(Badge, { tone: "info" }, "Running"));
    assert.match(html, /^<span[^>]*>Running<\/span>$/);
  });

  test("a text change crossfades: the old words leave aria-hidden, the new ones arrive", { skip }, async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    mounted.push(root);
    await act(async () => root.render(h(Badge, { tone: "info" }, "Running")));
    await act(async () => root.render(h(Badge, { tone: "success" }, "Done")));
    await act(async () => {
      await Promise.resolve();
    });
    const leaving = container.querySelector('[aria-hidden="true"][inert]');
    assert.ok(leaving, "outgoing layer");
    assert.equal(leaving.textContent, "Running");
    assert.match(container.textContent, /Done/);
  });

  test("the badge width glides from the old label to the new one on the enter timing", { skip }, async () => {
    const calls = [];
    const proto = window.HTMLElement.prototype;
    const originalAnimate = window.Element.prototype.animate;
    const originalRect = proto.getBoundingClientRect;
    // Width follows the label shown (the outgoing layer takes no width): 10px per character.
    proto.getBoundingClientRect = function () {
      const live = [...this.childNodes].map((n) => (n.querySelector ? n.querySelector(":scope > span:not([inert])") ?? n : n));
      const text = live.map((n) => n.textContent).join("");
      return { width: text.length * 10, height: 20, top: 0, left: 0, right: 0, bottom: 0 };
    };
    window.Element.prototype.animate = function (keyframes, options) {
      calls.push({ keyframes, options });
      return { playState: "running", cancel() {} };
    };
    const container = document.createElement("div");
    container.style.setProperty("--motion-enter-duration", "500ms");
    container.style.setProperty("--motion-enter-easing", "cubic-bezier(0.32, 0.72, 0, 1)");
    document.body.appendChild(container);
    const root = createRoot(container);
    mounted.push(root);
    try {
      await act(async () => root.render(h(Badge, { tone: "success" }, "Complete")));
      await act(async () => root.render(h(Badge, { tone: "danger" }, "Failed")));
      await act(async () => {
        await Promise.resolve();
      });
      assert.equal(calls.length, 1, "one width glide");
      assert.deepEqual(calls[0].keyframes, [{ width: "80px" }, { width: "60px" }]);
      assert.equal(calls[0].options.duration, 500);
      assert.equal(calls[0].options.easing, "cubic-bezier(0.32, 0.72, 0, 1)");
    } finally {
      window.Element.prototype.animate = originalAnimate;
      proto.getBoundingClientRect = originalRect;
    }
  });

  test("reduced motion (enter timing 0): the label swaps with no width glide", { skip }, async () => {
    const calls = [];
    const originalAnimate = window.Element.prototype.animate;
    window.Element.prototype.animate = function () {
      calls.push(1);
      return { playState: "running", cancel() {} };
    };
    const container = document.createElement("div");
    container.style.setProperty("--motion-enter-duration", "0ms");
    document.body.appendChild(container);
    const root = createRoot(container);
    mounted.push(root);
    try {
      await act(async () => root.render(h(Badge, { tone: "info" }, "Running")));
      await act(async () => root.render(h(Badge, { tone: "success" }, "Complete")));
      await act(async () => {
        await Promise.resolve();
      });
      assert.equal(calls.length, 0);
    } finally {
      window.Element.prototype.animate = originalAnimate;
    }
  });

  test("a non-text badge never wraps", { skip }, async () => {
    const container = await mount(h(Badge, null, h("b", null, "x")));
    assert.equal(container.querySelector("[data-swapping]")?.outerHTML ?? null, null);
    assert.equal(container.querySelector('[aria-hidden="true"][inert]')?.outerHTML ?? null, null);
  });
});

/** Waits out a useExit timer (the test sets --motion-exit-duration to 60ms). */
const waitForExit = () =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 120));
  });

describe("Exit motion", () => {
  test("ToolCallCard: closing keeps the panel for its exit (inert, exit class), then removes it", { skip }, async () => {
    const container = await mount(h(ToolCallCard, { name: "stripe.charges.list", status: "done", args: { limit: 3 }, result: "3 charges", defaultExpanded: true }));
    const button = container.querySelector("button[aria-expanded]");
    const panelId = button.getAttribute("aria-controls");
    await act(async () => button.click());
    assert.equal(button.getAttribute("aria-expanded"), "false");
    const leaving = document.getElementById(panelId);
    assert.ok(leaving, "panel stays while it exits");
    assert.ok(leaving.hasAttribute("inert"));
    assert.match(leaving.className, /_glideClosing_/);
    assert.match(leaving.querySelector('[class*="_body_"]').className, /_exit_/);
    await waitForExit();
    assert.equal(document.getElementById(panelId)?.outerHTML ?? null, null, "gone once the exit ends");
  });

  test("ToolCallCard: reopening during the exit keeps the panel", { skip }, async () => {
    const container = await mount(h(ToolCallCard, { name: "x", status: "done", result: "ok", defaultExpanded: true }));
    const button = container.querySelector("button[aria-expanded]");
    const panelId = button.getAttribute("aria-controls");
    await act(async () => button.click());
    await act(async () => button.click());
    await waitForExit();
    const panel = document.getElementById(panelId);
    assert.ok(panel);
    assert.doesNotMatch(panel.className, /_glideClosing_/);
  });
});

const STEPS = [
  { id: "a", label: "Read the invoice" },
  { id: "b", label: "Draft the patch" },
  { id: "c", label: "Run the tests", needsApproval: true },
];

const rowOf = (container, label) => [...container.querySelectorAll("li")].find((li) => li.textContent.includes(label));

describe("AgentPlan motion", () => {
  test("formatElapsed: whole seconds, then minutes with padded seconds", () => {
    assert.equal(formatElapsed(0), "0s");
    assert.equal(formatElapsed(4200), "4s");
    assert.equal(formatElapsed(64000), "1m 04s");
    assert.equal(formatElapsed(750000), "12m 30s");
  });

  test("server render: no step times yet; the running step pulses unless it waits for approval", () => {
    const run = renderToStaticMarkup(h(AgentPlan, { title: "Plan", steps: STEPS, status: "running", currentStepId: "b" }));
    assert.doesNotMatch(run, /_elapsed_/);
    const rows = run.split("<li").slice(1);
    assert.match(rows[1], /_pulsing_/);
    assert.doesNotMatch(rows[0], /_pulsing_/);
    const waiting = renderToStaticMarkup(h(AgentPlan, { title: "Plan", steps: STEPS, status: "running", currentStepId: "c" }));
    assert.doesNotMatch(waiting, /_pulsing_/, "a step waiting for approval does not breathe");
  });

  test("the current step is timed live (hidden from AT), then its time freezes on the row", { skip }, async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    mounted.push(root);
    const flush = () => act(async () => {
      await Promise.resolve();
    });
    await act(async () => root.render(h(AgentPlan, { title: "Plan", steps: STEPS, status: "running", currentStepId: "a" })));
    await flush();
    const live = rowOf(container, "Read the invoice").querySelector('[class*="_elapsed_"]');
    assert.ok(live, "live timer on the running step");
    assert.equal(live.textContent, "0s");
    assert.equal(live.getAttribute("aria-hidden"), "true");
    assert.equal(rowOf(container, "Draft the patch").querySelector('[class*="_elapsed_"]')?.outerHTML ?? null, null, "pending steps have no time");

    await act(async () => root.render(h(AgentPlan, { title: "Plan", steps: STEPS, status: "running", currentStepId: "b" })));
    await flush();
    const frozen = rowOf(container, "Read the invoice").querySelector('[class*="_elapsed_"]');
    assert.ok(frozen, "the finished step keeps its time");
    assert.equal(frozen.hasAttribute("aria-hidden"), false, "a frozen time is read out with the row");
    assert.ok(rowOf(container, "Draft the patch").querySelector('[class*="_elapsed_"]'), "the next step is timed");
  });

  test("a failed step keeps its time; Retry (running again) restarts it from zero", { skip }, async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    mounted.push(root);
    const flush = () => act(async () => {
      await Promise.resolve();
    });
    const props = { title: "Plan", steps: STEPS, currentStepId: "b", onRetryStep: () => {} };
    await act(async () => root.render(h(AgentPlan, { ...props, status: "running" })));
    await flush();
    await act(async () => root.render(h(AgentPlan, { ...props, status: "failed" })));
    await flush();
    const failed = rowOf(container, "Draft the patch");
    assert.match(failed.className, /_failed_/);
    assert.ok(failed.querySelector('[class*="_elapsed_"]'), "failed step shows how long it ran");
    await act(async () => root.render(h(AgentPlan, { ...props, status: "running" })));
    await flush();
    const again = rowOf(container, "Draft the patch").querySelector('[class*="_elapsed_"]');
    assert.equal(again.textContent, "0s");
    assert.equal(again.getAttribute("aria-hidden"), "true");
  });
});

describe("Chat streaming", () => {
  const msgs = (content, status) => [
    { id: "u", role: "user", content: "How did MRR move?" },
    { id: "a", role: "assistant", content, status },
  ];

  test("server render: streamed text is plain, no word spans", () => {
    const html = renderToStaticMarkup(h(Chat, { messages: msgs("MRR rose", "streaming") }));
    assert.match(html, />MRR rose<span[^>]*_caret_/);
    assert.doesNotMatch(html, /_streamWord_/);
  });

  test("words that arrive get their own fade spans; the shown part stays plain; done folds back", { skip }, async () => {
    const container = await mount(h(Chat, { messages: msgs("MRR rose", "streaming") }));
    const copy = () => container.querySelector('article:last-of-type p');
    await act(async () => mountedRoot().render(h(Chat, { messages: msgs("MRR rose 10.9% this month", "streaming") })));
    const words = [...copy().querySelectorAll('[class*="_streamWord_"]')].map((w) => w.textContent);
    assert.deepEqual(words, ["10.9%", "this", "month"]);
    assert.match(copy().textContent, /^MRR rose 10\.9% this month$/);
    await act(async () => mountedRoot().render(h(Chat, { messages: msgs("MRR rose 10.9% this month.", undefined) })));
    assert.equal(copy().querySelectorAll('[class*="_streamWord_"]').length, 0);
    assert.equal(copy().textContent, "MRR rose 10.9% this month.");
  });

  test("the active thinking step shimmers; done and pending steps do not", () => {
    const html = renderToStaticMarkup(
      h(Chat, {
        messages: msgs("Hi", undefined),
        isThinking: true,
        thinkingSteps: [
          { label: "Read invoices", status: "done" },
          { label: "Compare months", status: "active" },
          { label: "Write answer", status: "pending" },
        ],
      }),
    );
    assert.match(html, /data-nistha="shimmertext"[^>]*>|_stepShimmer_[^"]*"[^>]*><span[^>]*>Compare months</);
    assert.doesNotMatch(html, /_stepShimmer_[^"]*"[^>]*><span[^>]*>Read invoices</);
  });
});

describe("ThinkingAnimation and Skeleton", () => {
  test("ThinkingAnimation's label shimmers inside the aria-hidden label; status keeps the name", () => {
    const html = renderToStaticMarkup(h(ThinkingAnimation, { label: "Thinking" }));
    assert.match(html, /role="status" aria-label="Thinking"/);
    assert.match(html, /_label_[^"]*" aria-hidden="true"><span class="[^"]*_shimmer_/);
  });

  test("Skeleton with children that render loaded stays bare (no wrapper)", () => {
    const html = renderToStaticMarkup(h(Skeleton, { loading: false }, h("p", null, "Ready")));
    assert.equal(html, "<p>Ready</p>");
  });

  test("Skeleton: the live swap adds no wrapper; table rows fade their cells", { skip }, async () => {
    const calls = [];
    const original = window.Element.prototype.animate;
    window.Element.prototype.animate = function (keyframes, options) {
      calls.push({ tag: this.tagName, keyframes, options });
      return { cancel() {} };
    };
    window.document.documentElement.style.setProperty("--motion-enter-duration", "500ms");
    try {
      const row = h("tr", null, h("td", null, "INV-1842"), h("td", null, "$1,240.00"));
      const table = (loading) => h("table", null, h("tbody", null, h(Skeleton, { loading, lines: 1 }, row)));
      const container = await mount(table(true));
      await act(async () => mountedRoot().render(table(false)));
      const tr = container.querySelector("tr");
      assert.equal(tr.parentElement.tagName, "TBODY", "the row sits straight in tbody, no wrapper");
      assert.equal(container.querySelector("tbody").children.length, 1);
      assert.deepEqual(calls.map((call) => call.tag), ["TD", "TD"], "cells fade, not the row");
      assert.equal(calls[0].keyframes[0].opacity, 0);
    } finally {
      window.Element.prototype.animate = original;
      window.document.documentElement.style.removeProperty("--motion-enter-duration");
    }
  });

  test("Skeleton: content loaded from the start does not animate; loading again shows bones", { skip }, async () => {
    const calls = [];
    const original = window.Element.prototype.animate;
    window.Element.prototype.animate = function () {
      calls.push(this.tagName);
      return { cancel() {} };
    };
    try {
      const container = await mount(h(Skeleton, { loading: false, lines: 2 }, h("p", null, "Ready")));
      assert.equal(container.firstChild.tagName, "P");
      assert.deepEqual(calls, []);
      await act(async () => mountedRoot().render(h(Skeleton, { loading: true, lines: 2 }, h("p", null, "Ready"))));
      assert.equal(container.querySelector("p")?.outerHTML ?? null, null);
    } finally {
      window.Element.prototype.animate = original;
    }
  });
});

describe("Progress, Tabs, ApprovalCard, NotificationStack", () => {
  test("Progress fill slides with a transform, not a width", () => {
    const html = renderToStaticMarkup(h(Progress, { value: 40, ariaLabel: "Upload" }));
    assert.match(html, /_fill_[^"]*" style="transform:translateX\(-60%\)"/);
    assert.doesNotMatch(html, /style="width:40%"/);
  });

  test("Tabs line: the underline is a scaled one-pixel bar; no glide before the first placement", () => {
    const items = [
      { id: "a", label: "Overview", content: "A" },
      { id: "b", label: "Usage", content: "B" },
    ];
    const html = renderToStaticMarkup(h(Tabs, { items, variant: "line", ariaLabel: "Sections" }));
    assert.match(html, /_indicator_[^"]*"[^>]*style="transform:translate\(0px, 0px\) scaleX\(0\);width:1px/);
    assert.doesNotMatch(html, /data-glide/);
  });

  test("ApprovalCard resolved on screen exits, then its resolved row rises in; resolved from the start is still", { skip }, async () => {
    const base = { title: "Refund $240", action: { kind: "command", command: "stripe refunds create --amount 240" }, onApprove: () => {}, onDeny: () => {} };
    const still = renderToStaticMarkup(h(ApprovalCard, { ...base, status: "approved" }));
    assert.doesNotMatch(still, /_riseIn_/);
    const container = await mount(h(ApprovalCard, { ...base, status: "pending" }));
    await act(async () => mountedRoot().render(h(ApprovalCard, { ...base, status: "approved" })));
    // First the card exits (it stays, marked exiting) ...
    assert.match(container.querySelector("article").className, /_exiting_/);
    assert.doesNotMatch(container.querySelector("article").className, /_riseIn_/);
    // ... then, once the exit is over, the resolved row rises in.
    await waitForExit();
    const row = container.querySelector("article");
    assert.match(row.className, /_riseIn_/);
    assert.match(row.textContent, /Approved/);
  });

  test("NotificationStack: first render still; an item that arrives is marked to glide in", { skip }, async () => {
    const one = [{ id: "n1", title: "Payment failed", time: "09:42" }];
    const two = [{ id: "n2", title: "Invoice paid", time: "09:50" }, ...one];
    const container = await mount(h(NotificationStack, { items: one, inline: true }));
    assert.equal(container.querySelector("[data-arrived]")?.outerHTML ?? null, null);
    await act(async () => mountedRoot().render(h(NotificationStack, { items: two, inline: true })));
    const arrivedRows = [...container.querySelectorAll("[data-arrived]")];
    assert.equal(arrivedRows.length, 1);
    assert.match(arrivedRows[0].textContent, /Invoice paid/);
  });
});

describe("Check and cross draw in on a live change", () => {
  const drawn = (container) => [...container.querySelectorAll("svg")].filter((svg) => /_strokeDraw_/.test(svg.getAttribute("class") ?? ""));

  test("DoneCheck: first load is still; a check that turns met or not met draws its mark once", { skip }, async () => {
    const at = (a, b) => [
      { id: "a", text: "Every SKU priced", status: a },
      { id: "b", text: "Totals match", status: b },
    ];
    assert.doesNotMatch(renderToStaticMarkup(h(DoneCheck, { title: "EU prices", criteria: at("met", "not_met") })), /_strokeDraw_/);
    const container = await mount(h(DoneCheck, { title: "EU prices", criteria: at("met", "checking") }));
    assert.equal(drawn(container).length, 0);
    await act(async () => mountedRoot().render(h(DoneCheck, { title: "EU prices", criteria: at("met", "not_met") })));
    assert.equal(drawn(container).length, 1, "only the row that changed draws");
    // The next change resets it: the earlier row does not replay.
    await act(async () => mountedRoot().render(h(DoneCheck, { title: "EU prices", criteria: at("unverified", "not_met") })));
    assert.equal(drawn(container).length, 0, "unverified has no mark to draw");
  });

  test("AgentTrail: done and failed markers draw only on a live change, in both variants; rows that arrive rise in", { skip }, async () => {
    for (const variant of ["rail", "list"]) {
      const steps = (s2) => [
        { id: "1", label: "Read auth module", status: "done", duration: "4.1s" },
        { id: "2", label: "Run unit tests", status: s2 },
      ];
      assert.doesNotMatch(renderToStaticMarkup(h(AgentTrail, { title: "Login limit", steps: steps("failed"), variant })), /_strokeDraw_/);
      const container = await mount(h(AgentTrail, { title: "Login limit", steps: steps("running"), variant }));
      assert.equal(drawn(container).length, 0, variant);
      await act(async () => mountedRoot().render(h(AgentTrail, { title: "Login limit", steps: steps("failed"), variant })));
      assert.equal(drawn(container).length, 1, variant);
      // A new row that arrives already done rises in, but has no change to draw.
      const more = [...steps("failed"), { id: "3", label: "Retry tests", status: "done" }];
      await act(async () => mountedRoot().render(h(AgentTrail, { title: "Login limit", steps: more, variant })));
      assert.equal(drawn(container).length, 0, variant);
      assert.equal(container.querySelectorAll("[data-arrived]").length, 1, variant);
    }
  });

  /** Renders `a`, then `b`; returns how many marks draw on first load and after the change. */
  async function liveDraws(Component, a, b) {
    const still = renderToStaticMarkup(h(Component, b));
    assert.doesNotMatch(still, /_strokeDraw_/, "server markup never draws");
    const container = await mount(h(Component, a));
    const first = drawn(container).length;
    await act(async () => mountedRoot().render(h(Component, b)));
    return { first, after: drawn(container), container };
  }

  test("AgentPlan: a step that turns done or failed live draws its mark", { skip }, async () => {
    const steps = [{ id: "s1", label: "Read" }, { id: "s2", label: "Edit" }, { id: "s3", label: "Test" }];
    const { first, after } = await liveDraws(
      AgentPlan,
      { title: "Fix rounding", status: "running", steps, currentStepId: "s2" },
      { title: "Fix rounding", status: "running", steps, currentStepId: "s3" },
    );
    assert.equal(first, 0, "s1 was already done on load");
    assert.equal(after.length, 1, "only s2 draws");
    const failed = await liveDraws(
      AgentPlan,
      { title: "Fix rounding", status: "running", steps, currentStepId: "s3" },
      { title: "Fix rounding", status: "failed", steps, currentStepId: "s3" },
    );
    assert.equal(failed.after.length, 1, "the failed step draws its cross");
    assert.equal(failed.after[0].querySelectorAll("path").length, 2);
  });

  test("ToolCallCard: the card and each grouped call draw when they finish live", { skip }, async () => {
    const single = await liveDraws(ToolCallCard, { name: "search_files", status: "running" }, { name: "search_files", status: "error" });
    assert.equal(single.first, 0);
    assert.equal(single.after.length, 1);
    const calls = (s2) => [
      { id: "c1", name: "read", status: "done" },
      { id: "c2", name: "write", status: s2 },
    ];
    const group = await liveDraws(
      ToolCallCard,
      { name: "Edits", status: "running", calls: calls("running"), defaultExpanded: true },
      { name: "Edits", status: "running", calls: calls("done"), defaultExpanded: true },
    );
    assert.equal(group.first, 0);
    assert.equal(group.after.length, 1, "only c2 draws");
  });

  test("AgentFleet: a sub-agent that turns done live draws its check", { skip }, async () => {
    const agent = (s2) => ({
      id: "a",
      name: "Billing",
      status: "running",
      cost: "$1",
      subAgents: [
        { id: "x", name: "Reader", status: "done" },
        { id: "y", name: "Writer", status: s2 },
      ],
    });
    const { first, after } = await liveDraws(AgentFleet, { agents: [agent("running")], expandedId: "a" }, { agents: [agent("done")], expandedId: "a" });
    assert.equal(first, 0);
    assert.equal(after.length, 1);
  });

  test("AgentOverview: an agent that turns done live draws its check", { skip }, async () => {
    const now = Date.UTC(2026, 10, 12, 12, 0, 0);
    const agents = [{ id: "plan", name: "Planner" }, { id: "code", name: "Coder" }];
    const events = (status) => [
      { id: "e1", agentId: "plan", title: "Split the epic", status: "done", start: now - 100 * 60000, end: now - 80 * 60000 },
      { id: "e2", agentId: "code", title: "Refactor totals", status, start: now - 20 * 60000, ...(status === "done" ? { end: now - 60000 } : {}) },
    ];
    const { first, after } = await liveDraws(
      AgentOverview,
      { agents, events: events("running"), since: now - 120 * 60000 },
      { agents, events: events("done"), since: now - 120 * 60000 },
    );
    assert.equal(first, 0);
    assert.equal(after.length, 1);
  });

  test("SetupGuide: a task ticked off live draws its check", { skip }, async () => {
    const tasks = (s2) => [
      { id: "company", label: "Add company details", status: "done" },
      { id: "payments", label: "Connect payments", status: s2 },
      // One task still open, so the list stays (all done swaps it for the "all set" panel).
      { id: "team", label: "Invite your team", status: "todo" },
    ];
    const { first, after } = await liveDraws(SetupGuide, { title: "Set up", tasks: tasks("current") }, { title: "Set up", tasks: tasks("done") });
    assert.equal(first, 0);
    assert.equal(after.length, 1);
  });

  test("RunningNow: a run that turns failed live draws its cross", { skip }, async () => {
    const items = (s2) => [
      { id: "a", name: "Billing", status: "failed" },
      { id: "b", name: "Docs", status: s2 },
    ];
    const { first, after } = await liveDraws(RunningNow, { items: items("running"), layout: "stack" }, { items: items("failed"), layout: "stack" });
    assert.equal(first, 0, "a was already failed on load");
    assert.equal(after.length, 1);
  });

  test("AgentMonitor: the run finishing live draws the headline, bar and final-step marks; folding does not replay", { skip }, async () => {
    const steps = (s2) => [
      { id: "s1", tool: "read_file", status: "done" },
      { id: "s2", tool: "write_file", status: s2 },
    ];
    const base = { name: "Billing", headline: "Writing", elapsed: "0:03" };
    const full = await liveDraws(AgentMonitor, { ...base, status: "running", steps: steps("running") }, { ...base, status: "done", steps: steps("done") });
    assert.equal(full.first, 0);
    assert.ok(full.after.length >= 1, "the headline check draws");
    const stepCheck = full.after.find((svg) => /_stepCheckDraw_/.test(svg.getAttribute("class")));
    assert.ok(stepCheck, "the final step's bare Check draws with the longer dash");
    await act(async () => mountedRoot().render(h(AgentMonitor, { ...base, status: "done", steps: steps("done"), collapsed: true })));
    assert.equal(drawn(full.container).length, 0, "folding after the finish does not replay");
    const bar = await liveDraws(AgentMonitor, { ...base, status: "running", collapsed: true }, { ...base, status: "failed", collapsed: true });
    assert.equal(bar.first, 0);
    assert.equal(bar.after.length, 1, "the bar's end cross draws");
  });

  test("the shared draw dash is a custom property, 12 by default; AgentMonitor's bare Check sets 24", async () => {
    const { readFileSync } = await import("node:fs");
    const motionCss = readFileSync(new URL("../ui/shared/motion.module.css", import.meta.url), "utf8");
    assert.equal((motionCss.match(/var\(--stroke-draw-length, 12\)/g) ?? []).length, 4);
    const monitorCss = readFileSync(new URL("../ui/AgentMonitor/AgentMonitor.module.css", import.meta.url), "utf8");
    assert.match(monitorCss, /\.stepCheckDraw \{\s*--stroke-draw-length: 24;/);
  });

  test("AgentTrail rows that arrive rise out of the enter blur; reduced motion turns it off", async () => {
    const { readFileSync } = await import("node:fs");
    const css = readFileSync(new URL("../ui/AgentTrail/AgentTrail.module.css", import.meta.url), "utf8");
    const frames = css.match(/@keyframes trail-arrive \{([\s\S]*?)\n\}/)[1];
    assert.match(frames, /opacity: 0;\s*filter: blur\(var\(--motion-enter-blur\)\);\s*transform: translateY\(var\(--space-1\)\);/);
    assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{\s*\.step\[data-arrived\],\s*\.listStep\[data-arrived\] \{\s*animation: none;/);
  });
});

describe("Tabs keep panels mounted", () => {
  test("a switched-away panel stays mounted (inert, hidden) and keeps its input state", { skip }, async () => {
    const items = [
      { id: "a", label: "Overview", content: h("input", { "aria-label": "Note", defaultValue: "" }) },
      { id: "b", label: "Usage", content: h("p", null, "Usage panel") },
    ];
    const container = await mount(h(Tabs, { items, ariaLabel: "Sections" }));
    const input = container.querySelector("input");
    input.value = "draft text";
    const tabs = [...container.querySelectorAll('[role="tab"]')];
    await act(async () => tabs[1].click());
    const panels = [...container.querySelectorAll('[role="tabpanel"]')];
    assert.equal(panels.length, 2, "the visited panel is still mounted");
    assert.ok(panels[0].hasAttribute("inert"));
    assert.match(panels[0].className, /_panelHidden_/);
    assert.match(panels[1].className, /_panelActive_/);
    await act(async () => tabs[0].click());
    assert.ok(container.querySelector("input") === input, "same input node, not rebuilt");
    assert.equal(input.value, "draft text");
  });

  test("server render: only the selected panel is mounted", () => {
    const items = [
      { id: "a", label: "Overview", content: "A" },
      { id: "b", label: "Usage", content: "B" },
    ];
    const html = renderToStaticMarkup(h(Tabs, { items, ariaLabel: "Sections" }));
    assert.equal((html.match(/role="tabpanel"/g) ?? []).length, 1);
  });
});
