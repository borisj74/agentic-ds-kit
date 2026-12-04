/**
 * HoverCard (focus, Enter/Space toggle, Escape, touch pin) and CitedAnswer's citation hover card and
 * source stack (button marks, KitLabels pill, mounted inert list, highlight, favicon), CitedAnswer's web
 * search trail, and AgentTrail's header prop.
 * Uses jsdom (kit devDependency) for a DOM. Runs against the built kit (dist); `npm test` builds first.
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
let HoverCard;
let CitedAnswer;
let KitLabelsProvider;
let AgentTrail;
const mounted = [];

function installDom() {
  dom = new JSDOM("<!doctype html><html><body></body></html>", { pretendToBeVisual: true, url: "http://localhost/" });
  const { window } = dom;
  const globals = {
    window,
    document: window.document,
    navigator: window.navigator,
    HTMLElement: window.HTMLElement,
    Node: window.Node,
    Element: window.Element,
    Event: window.Event,
    KeyboardEvent: window.KeyboardEvent,
    MouseEvent: window.MouseEvent,
    PointerEvent: window.PointerEvent ?? window.MouseEvent,
    getComputedStyle: window.getComputedStyle.bind(window),
    requestAnimationFrame: window.requestAnimationFrame.bind(window),
    cancelAnimationFrame: window.cancelAnimationFrame.bind(window),
  };
  for (const [key, value] of Object.entries(globals)) {
    Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
  }
  window.matchMedia ??= () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
  globalThis.matchMedia = window.matchMedia;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
}

before(async () => {
  if (skip) return;
  installDom();
  const React = await import("react");
  h = React.createElement;
  act = React.act;
  ({ createRoot } = await import("react-dom/client"));
  ({ renderToStaticMarkup } = await import("react-dom/server"));
  ({ HoverCard } = await import("../dist/ui/HoverCard/HoverCard.js"));
  ({ CitedAnswer } = await import("../dist/ui/CitedAnswer/CitedAnswer.js"));
  ({ KitLabelsProvider } = await import("../dist/ui/shared/labels.js"));
  ({ AgentTrail } = await import("../dist/ui/AgentTrail/AgentTrail.js"));
});

after(async () => {
  if (skip) return;
  while (mounted.length) {
    const root = mounted.pop();
    await act(async () => root.unmount());
  }
  document.body.innerHTML = "";
  dom.window.close();
});

async function render(element) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  mounted.push(root);
  await act(async () => root.render(element));
  return {
    container,
    async rerender(next) {
      await act(async () => root.render(next));
    },
    async unmount() {
      await act(async () => root.unmount());
      mounted.splice(mounted.indexOf(root), 1);
      container.remove();
    },
  };
}

async function press(key) {
  const target = document.activeElement ?? document.body;
  let event;
  await act(async () => {
    event = new window.KeyboardEvent("keydown", { key, bubbles: true, cancelable: true });
    target.dispatchEvent(event);
  });
  return event;
}

async function tap(element) {
  await act(async () => {
    const Ctor = window.PointerEvent ?? window.MouseEvent;
    const down = new Ctor("pointerdown", { bubbles: true, cancelable: true });
    Object.defineProperty(down, "pointerType", { value: "touch" });
    element.dispatchEvent(down);
    element.click();
  });
}

const cardIn = (text) => [...document.body.children].find((node) => node.getAttribute("aria-hidden") === "true" && node.textContent.includes(text));

describe("HoverCard", { skip }, () => {
  test("focus opens it, the trigger is described, Escape closes it", async () => {
    const view = await render(h(HoverCard, { content: "Billing API · Rounding rules" }, h("button", { id: "t", type: "button" }, "[1]")));
    const trigger = document.getElementById("t");
    const described = document.getElementById(trigger.getAttribute("aria-describedby"));
    assert.equal(described.textContent, "Billing API · Rounding rules");
    await act(async () => trigger.focus());
    assert.ok(cardIn("Billing API"), "open on focus");
    const esc = await press("Escape");
    assert.ok(esc.defaultPrevented);
    assert.equal(cardIn("Billing API"), undefined, "closed on Escape");
    await view.unmount();
  });

  test("Enter and Space toggle the card instead of clicking the trigger", async () => {
    let clicks = 0;
    const changes = [];
    const view = await render(
      h(
        HoverCard,
        { content: "Passage", onOpenChange: (open) => changes.push(open) },
        h("button", { id: "t", type: "button", onClick: () => (clicks += 1) }, "[1]"),
      ),
    );
    const trigger = document.getElementById("t");
    await act(async () => trigger.focus());
    const enter = await press("Enter");
    assert.ok(enter.defaultPrevented, "Enter does not activate the trigger");
    assert.ok(cardIn("Passage"), "Enter pins it open");
    await press(" ");
    assert.equal(cardIn("Passage"), undefined, "Space closes it");
    await press(" ");
    assert.ok(cardIn("Passage"), "Space opens it again");
    assert.equal(clicks, 0);
    assert.deepEqual(changes, [true, false, true]);
    await view.unmount();
  });

  test("on touch the first tap pins it and the second reaches the trigger", async () => {
    let clicks = 0;
    const view = await render(h(HoverCard, { content: "Tapped" }, h("button", { id: "t", type: "button", onClick: () => (clicks += 1) }, "[1]")));
    const trigger = document.getElementById("t");
    await tap(trigger);
    assert.ok(cardIn("Tapped"), "first tap pins");
    assert.equal(clicks, 0, "first tap does not click");
    await tap(trigger);
    assert.equal(clicks, 1, "second tap clicks");
    await act(async () => {
      document.body.dispatchEvent(new window.MouseEvent("pointerdown", { bubbles: true }));
    });
    assert.equal(cardIn("Tapped"), undefined, "a tap outside closes it");
    await view.unmount();
  });
});

const CITES = [
  {
    id: "1",
    title: "Refunds · Annual plans",
    href: "https://docs.example.com/billing/refunds",
    origin: "docs.example.com/billing/refunds",
    favicon: "/favicon.svg",
    snippet: "The unused part is prorated by the day and refunded.",
    highlight: "prorated by the day",
  },
  { id: "2", title: "Tax on refunds", origin: "docs.example.com/billing/tax", snippet: "Tax goes back with its line." },
  { id: "3", title: "Credits policy", missing: true },
];
const TEXT = "Prorated by the day[1]. Tax too[2]. Credits never expire[3].";

describe("CitedAnswer citation hover card and source stack", { skip }, () => {
  test("marks are buttons with the old names; the pill uses KitLabels; the closed list stays mounted and inert", () => {
    const html = renderToStaticMarkup(h(CitedAnswer, { content: TEXT, citations: CITES, openSources: false }));
    assert.match(html, /<button type="button"[^>]*aria-label="Source 1: Refunds · Annual plans"/);
    assert.match(html, /aria-label="Source 3: missing, Credits policy"/);
    assert.doesNotMatch(html, /href="#/, "marks are no longer in-page links");
    assert.match(html, /aria-expanded="false"/);
    assert.match(html, />3 sources · 1 missing</);
    assert.match(html, /inert=""[^>]*><div[^>]*><div[^>]*><span[^>]*aria-hidden="true"><\/span><ol id="[^"]+-sources"/, "closed list mounted and inert, gliding fill first");
    assert.match(html, /<mark[^>]*>prorated by the day<\/mark>/);
    assert.match(html, /<img[^>]*src="\/favicon.svg"/, "the hover card keeps the favicon");
    assert.doesNotMatch(html.slice(html.indexOf("aria-expanded")), /<img/, "the toggle's marks never show a favicon");
  });

  test("KitLabelsProvider rewords the pill", () => {
    const html = renderToStaticMarkup(
      h(
        KitLabelsProvider,
        { labels: { sourceCount: (n) => `${n} Quellen`, missingSourceCount: (n) => `${n} fehlen` } },
        h(CitedAnswer, { content: TEXT, citations: CITES }),
      ),
    );
    assert.match(html, />3 Quellen · 1 fehlen</);
  });

  test("hovering a mark's card shows the site, title and marked passage; a click opens the list and focuses the row", async () => {
    const clicked = [];
    const view = await render(h(CitedAnswer, { content: TEXT, citations: CITES.slice(0, 2), onCitationClick: (id) => clicked.push(id) }));
    const mark = view.container.querySelector('button[aria-label^="Source 1"]');
    await act(async () => mark.focus());
    const cardNode = cardIn("Refunds · Annual plans");
    assert.ok(cardNode, "card open on focus");
    assert.match(cardNode.textContent, /docs\.example\.com/);
    assert.equal(cardNode.querySelector("mark").textContent, "prorated by the day");
    const pill = view.container.querySelector("button[aria-expanded]");
    assert.equal(pill.getAttribute("aria-expanded"), "false");
    await act(async () => mark.click());
    await act(async () => new Promise((resolve) => setTimeout(resolve, 40)));
    assert.equal(pill.getAttribute("aria-expanded"), "true");
    assert.deepEqual(clicked, ["1"]);
    assert.equal(document.activeElement?.id.endsWith("-cite-1"), true, "the row takes focus");
    await view.unmount();
  });
});

const STEPS = [
  { id: "a", label: "First", status: "done", duration: "1s" },
  { id: "b", label: "Second", status: "running", timer: "2s" },
];

describe("AgentTrail header", { skip }, () => {
  test("by default the h3 title and the counter show and name the section", () => {
    const html = renderToStaticMarkup(h(AgentTrail, { title: "Run", steps: STEPS, variant: "list" }));
    assert.match(html, /<section[^>]*aria-labelledby="[^"]+"/);
    assert.doesNotMatch(html, /<section[^>]*aria-label="/);
    assert.match(html, /<h3[^>]*>Run<\/h3>/);
    assert.match(html, /aria-label="Step 2 of 2"/);
  });

  test("header={false} drops the h3 and the counter; the section takes aria-label={title}", () => {
    const html = renderToStaticMarkup(h(AgentTrail, { title: "Run", steps: STEPS, variant: "list", header: false }));
    assert.match(html, /<section[^>]*aria-label="Run"/);
    assert.doesNotMatch(html, /aria-labelledby/);
    assert.doesNotMatch(html, /<h3/);
    assert.doesNotMatch(html, /Step 2 of 2/);
    assert.match(html, /<ol/);
  });
});

const PAGES = [
  { id: "p1", title: "Refunds · Annual plans", href: "https://docs.example.com/refunds", favicon: "/favicon.svg" },
  { id: "p2", title: "Card refunds", href: "https://help.example.org/cards" },
];
const RUNNING_TRAIL = {
  status: "searching",
  queries: [
    { id: "1", text: "annual plan refund", status: "done" },
    { id: "2", text: "card refund time", status: "running" },
  ],
  read: [],
};
const DONE_TRAIL = {
  status: "done",
  queries: RUNNING_TRAIL.queries.map((query) => ({ ...query, status: "done" })),
  read: PAGES,
};

describe("CitedAnswer web search trail", { skip }, () => {
  test("without trail nothing changes", () => {
    const a = renderToStaticMarkup(h(CitedAnswer, { content: TEXT, citations: CITES }));
    const b = renderToStaticMarkup(h(CitedAnswer, { content: TEXT, citations: CITES, trail: undefined }));
    assert.equal(a, b);
    assert.doesNotMatch(a, /<section/);
  });

  test("done on first render: folded summary button, AgentTrail without header, pages as real links", () => {
    const html = renderToStaticMarkup(h(CitedAnswer, { content: TEXT, citations: CITES, trail: DONE_TRAIL }));
    assert.match(html, /<button type="button"[^>]*aria-expanded="false"[^>]*aria-controls="[^"]+-trail"/);
    assert.match(html, /Searched 2 queries · Read 2 sources/);
    assert.match(html, /<section[^>]*aria-label="Searched 2 queries · Read 2 sources"/);
    assert.doesNotMatch(html, /<h3/);
    assert.match(html, /<a[^>]*href="https:\/\/docs\.example\.com\/refunds"[^>]*target="_blank"/);
    assert.match(html, /\(opens in a new tab\)/);
    assert.doesNotMatch(html, /data-arrived/, "first render is still");
  });

  test("webSearchSummary pluralises", () => {
    const one = { status: "done", queries: [{ id: "1", text: "q", status: "done" }], read: [PAGES[0]] };
    const html = renderToStaticMarkup(h(CitedAnswer, { content: TEXT, citations: CITES, trail: one }));
    assert.match(html, /Searched 1 query · Read 1 source</);
  });

  test("open while running, says the running step once, folds when it turns done", async () => {
    const view = await render(h(CitedAnswer, { content: "", citations: [], emptyText: "", trail: RUNNING_TRAIL }));
    const toggle = view.container.querySelector('button[aria-controls$="-trail"]');
    const live = [...view.container.querySelectorAll('[aria-live="polite"]')].find((node) => !node.closest("button"));
    assert.equal(toggle.getAttribute("aria-expanded"), "true");
    assert.equal(live.textContent, "card refund time");
    assert.ok(view.container.querySelector('[aria-current="step"]'));
    const reading = { ...DONE_TRAIL, status: "reading", read: PAGES.slice(0, 1) };
    await view.unmount();

    const again = await render(h(CitedAnswer, { content: "", citations: [], emptyText: "", trail: reading }));
    const toggle2 = again.container.querySelector('button[aria-controls$="-trail"]');
    assert.equal(toggle2.getAttribute("aria-expanded"), "true");
    await again.rerender(h(CitedAnswer, { content: "", citations: [], emptyText: "", trail: DONE_TRAIL }));
    assert.equal(toggle2.getAttribute("aria-expanded"), "false");
    assert.match(toggle2.textContent, /Searched 2 queries · Read 2 sources/);
    assert.equal(again.container.querySelectorAll("li[data-arrived]").length >= 1, true, "a page that arrives live rises in");
    await act(async () => toggle2.click());
    assert.equal(toggle2.getAttribute("aria-expanded"), "true");
    await again.unmount();
  });
});

describe("CitedAnswer site tiles and sources toggle", { skip }, () => {
  const sites = ["alpha.example", "beta.example", "gamma.example", "delta.example", "eps.example", "zeta.example"];
  const letterCites = sites.map((site, index) => ({ id: String(index + 1), title: `Page ${index + 1}`, href: `https://${site}/a`, origin: site }));

  test("source marks: neutral letter tiles, no favicon, at most 4 then +N", () => {
    const withIcons = letterCites.map((cite, index) => (index === 0 ? { ...cite, favicon: "/favicon.svg" } : cite));
    const html = renderToStaticMarkup(h(CitedAnswer, { content: "One[1] two[2] three[3] four[4] five[5] six[6].", citations: withIcons }));
    const toggle = html.slice(html.indexOf("aria-expanded"), html.indexOf("6 sources"));
    const tints = [...toggle.matchAll(/class="[^"]*(tint[A-Za-z]+)[^"]*"/g)].map((match) => match[1]);
    assert.deepEqual(tints, ["tintNeutral", "tintNeutral", "tintNeutral", "tintNeutral"]);
    assert.doesNotMatch(toggle, /<img/);
    assert.match(toggle, />\+2</);
    const four = renderToStaticMarkup(h(CitedAnswer, { content: "One[1].", citations: letterCites.slice(0, 4) }));
    assert.doesNotMatch(four, />\+\d+</, "no +N at four sites");
  });

  test("with a trail the sources toggle is left out; marks still open the list", async () => {
    const html = renderToStaticMarkup(h(CitedAnswer, { content: TEXT, citations: CITES, trail: DONE_TRAIL }));
    assert.doesNotMatch(html, /aria-controls="[^"]+-sources"/);
    assert.match(html, /<ol id="[^"]+-sources"/);
    const view = await render(h(CitedAnswer, { content: TEXT, citations: CITES.slice(0, 2), trail: DONE_TRAIL }));
    const mark = view.container.querySelector('button[aria-label^="Source 1"]');
    await act(async () => mark.click());
    await act(async () => new Promise((resolve) => setTimeout(resolve, 40)));
    assert.equal(document.activeElement?.id.endsWith("-cite-1"), true, "the row takes focus");
    await view.unmount();
  });

  test("without a trail the sources toggle stays, with aria-expanded", () => {
    const html = renderToStaticMarkup(h(CitedAnswer, { content: TEXT, citations: CITES }));
    assert.match(html, /<button type="button"[^>]*aria-expanded="(true|false)"[^>]*aria-controls="[^"]+-sources"/);
  });
});
