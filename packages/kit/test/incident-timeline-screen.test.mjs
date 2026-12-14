/**
 * IncidentTimelineScreen: the landmarks and h1, the header line (severity, status, duration, owner),
 * the one solid primary per status, the impact strip, the timeline with its phase markers and Open,
 * the proposal Alert, the postmortem, the details rail, and the empty, loading and error states. Also
 * ActivityFeed variant="agent"'s marker rows, actor kinds and Open. Runs against the built kit (dist):
 * build first (npm run build -w agentic-ds-kit). CSS imports are stubbed so the pieces render on the
 * server with react-dom/server.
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
let renderToStaticMarkup;
let IncidentTimelineScreen;
let ActivityFeed;
let SAMPLE;

before(async () => {
  React = await import("react");
  ({ renderToStaticMarkup } = await import("react-dom/server"));
  ({ IncidentTimelineScreen } = await import("../dist/ui/IncidentTimelineScreen/IncidentTimelineScreen.js"));
  ({ ActivityFeed } = await import("../dist/ui/ActivityFeed/ActivityFeed.js"));
  SAMPLE = await import("../dist/ui/IncidentTimelineScreen/incidentTimeline.sample.js");
});

const render = (props = {}) => renderToStaticMarkup(React.createElement(IncidentTimelineScreen, props));
const stage = (name, extra = {}) => render({ ...SAMPLE.incidentSample(name), ...extra });
const solidPrimaries = (out) => [...out.matchAll(/<button[^>]*class="[^"]*solid[^"]*primary[^"]*"[^>]*>/gi)].length;
const text = (out) => out.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

describe("IncidentTimelineScreen", () => {
  test("own main named by the incident, h1, the app nav and the details rail", () => {
    const out = render();
    assert.match(out, /<main[^>]*aria-label="Payment run PR-2291 failed"/);
    assert.match(out, /<h1[^>]*>Payment run PR-2291 failed<\/h1>/);
    assert.match(out, /aria-label="App"/);
    assert.match(out, /<aside[^>]*aria-label="Incident details"/);
    assert.ok(out.includes("Billing operations"), "breadcrumb");
  });

  test("header line in order: SEV-1, Investigating, duration and start, owner; the start time shows once", () => {
    const out = text(render());
    const order = ["SEV-1", "Investigating", "Open 44m · started 02:14", "Owner"].map((word) => out.indexOf(word));
    assert.ok(order.every((at) => at >= 0), "all four parts");
    assert.deepEqual([...order].sort((a, b) => a - b), order, "in Paper's order");
    assert.match(out, /Owner (PS )?Priya Shah/);
    assert.ok(!out.includes("Detected 02:14 ·"), "no second start time under the Timeline title");
  });

  test("no className overrides on kit pieces: the header sits in a plain layout-header", () => {
    const out = render();
    assert.match(out, /<div class="layout-header"><header/);
  });

  test("one solid primary per status, and it moves the incident on", () => {
    const cases = [
      ["investigating", "Mark mitigated"],
      ["awaiting-approval", "Review proposal"],
      ["mitigated", "Resolve incident"],
      ["resolved", "Share postmortem"],
    ];
    for (const [name, label] of cases) {
      const out = stage(name);
      assert.equal(solidPrimaries(out), 1, name);
      assert.ok(out.includes(label), `${name}: ${label}`);
    }
  });

  test("impact strip before any charge goes out: hints say what the number is, not the number again", () => {
    const out = text(render());
    for (const part of ["1,204", "the whole run", "$312,480", "386", "all billed in the run", "$0", "run paused"]) assert.ok(out.includes(part), part);
    assert.ok(!out.includes("of 1,204"));
    assert.ok(!out.includes("of 386"));
    assert.equal(out.split("run paused").length - 1, 1, "Recovered says run paused once, as its meter label");
    assert.ok(!out.includes("of $312K at risk"), "no second line while paused");
  });

  test("impact strip: a Scoreboard named Impact with the four figures and a recovered meter", () => {
    const out = stage("mitigated");
    assert.ok(out.includes('aria-label="Impact"'));
    assert.match(out, /<article[^>]*>(?:(?!<\/article>)[\s\S])*?aria-label="Impact"/, "the divided strip sits in one Card frame");
    for (const label of ["Charges not sent", "At risk", "Customers affected", "Recovered so far"]) assert.ok(out.includes(label), label);
    assert.ok(out.includes("$188K"));
    assert.ok(out.includes("of $312K at risk"));
  });

  test("timeline: newest first, Detected marker, actor kinds in the meta words, Open per event", () => {
    const out = render();
    const plain = text(out);
    assert.ok(plain.includes("Detected"));
    assert.ok(!plain.includes(" Mitigated "), "no Mitigated marker yet");
    assert.ok(plain.indexOf("Processor auth check passed") < plain.indexOf("Payment run PR-2291 failed: the processor"), "newest first");
    assert.ok(plain.includes("Payments agent · Agent"));
    assert.ok(plain.includes("Priya Shah · Person"));
    assert.ok(plain.includes("Run scheduler · System"));
    const opens = [...out.matchAll(/<button[^>]*aria-labelledby="[^"]*-open [^"]*-sentence"[^>]*>/g)].length;
    assert.equal(opens, SAMPLE.SAMPLE_INCIDENT.events.length);
    assert.ok(plain.includes("10 events, newest first"), "card description counts the events");
    assert.ok(!plain.includes("events · newest first"), "no eyebrow");
    const header = out.match(/<header[^>]*>((?:(?!<\/header>)[\s\S])*Timeline(?:(?!<\/header>)[\s\S])*)<\/header>/);
    assert.ok(header, "the Timeline title sits in a Section header");
    assert.match(header[1], /<h2[^>]*>Timeline<\/h2>/, "Section title, h2");
    assert.ok(header[1].includes('aria-label="Show events from"'), "the actor filter is the Section's action, on the title row");
    assert.ok(plain.includes("The processor rejected the key ending 7Q2 on the first charge"), "first reason doesn't repeat the strip");
  });

  test("events open in place: each step has a chevron Open with aria-expanded, no Open text, no event Drawer", () => {
    const out = render();
    assert.ok(!text(out).includes(" Open 0"), "no visible Open text on the steps");
    const toggles = [...out.matchAll(/<button[^>]*aria-labelledby="[^"]*-open [^"]*-sentence"[^>]*>/g)].map((match) => match[0]);
    assert.equal(toggles.length, SAMPLE.SAMPLE_INCIDENT.events.length);
    for (const toggle of toggles) assert.match(toggle, /aria-expanded="false"/);
  });

  test("actor filter: a SegmentedControl with counts from actor.kind, markers not counted", () => {
    const out = render();
    assert.match(out, /role="radiogroup"[^>]*aria-label="Show events from"/);
    const plain = text(out);
    for (const label of ["All 10", "Agent 3", "People 4", "System 3"]) assert.ok(plain.includes(label), label);
  });

  test("mitigated and resolved add their markers; resolved fixes the duration and leads with the postmortem", () => {
    assert.ok(text(stage("mitigated")).includes("Mitigated"));
    const out = text(stage("resolved"));
    assert.ok(out.includes("Resolved in 3h 06m"));
    assert.ok(!out.includes("Open 3h"));
    assert.ok(out.indexOf("Postmortem") < out.indexOf("Charges not sent"), "postmortem on top");
    for (const word of ["Cause", "Impact", "Fix", "Follow-ups"]) assert.ok(out.includes(word), word);
  });

  test("awaiting approval: a warning Alert with an outline Review, and the proposal event", () => {
    const out = stage("awaiting-approval");
    const plain = text(out);
    assert.ok(plain.includes("Waiting on you"));
    assert.ok(plain.includes("Payments agent asks: Retry 1,204 charges in batches of 200?"));
    assert.ok(plain.includes("Proposed: retry 1,204 charges in batches of 200"));
    assert.equal(solidPrimaries(out), 1, "the Alert's Review is outline");
  });

  test("rail: Affected, Actions and Notes tabs with counts; Affected shows its customer count", () => {
    const out = stage("investigating");
    const plain = text(out);
    assert.ok(out.includes('aria-label="Incident details"'));
    for (const tab of ["Affected 386", "Actions 5", "Notes 2"]) assert.ok(plain.includes(tab), tab);
  });

  test("affected: grouped by status, the status said once in the group, then how many more", () => {
    const plain = text(stage("investigating"));
    assert.ok(plain.includes("Largest 8 of 386"));
    assert.equal(plain.split("Not sent").length - 1, 1, "Not sent once, not on every row");
    assert.ok(plain.includes("42 charges"));
    assert.ok(plain.includes("378 more · $237,650"), "more customers and their amount, from affectedTotals");
    assert.match(stage("investigating"), /<button[^>]*>(<[^>]+>)*Show all 386</, "Show all is a real button");
    assert.ok(plain.includes("386 not sent 0 retrying 0 recovered 0 declined"), "status counts line");
    const investigating = stage("investigating");
    assert.ok(investigating.includes('aria-label="Not sent: 386 of 386"'), "the not-sent share is a labelled Progress");
    assert.equal(plain.split(" Amount ").length - 1, 1, "Amount labels the first group only");
    assert.ok(investigating.includes('aria-label="Not sent customers"'), "each status has its own list");
    const without = text(stage("investigating", { affectedTotals: undefined }));
    assert.ok(without.includes("378 more") && !without.includes("378 more ·"), "no amount without totals");
    assert.ok(!without.includes("386 not sent"), "no counts line without totals");
    assert.ok(text(stage("mitigated")).includes("Not sent: 98 of 386") || stage("mitigated").includes('aria-label="Not sent: 98 of 386"'));
    const groupsLines = text(stage("mitigated"));
    for (const line of ["Largest 2 of 98", "Largest 3 of 53", "Largest 3 of 235"]) assert.ok(groupsLines.includes(line), line);
    const mitigated = stage("mitigated");
    const at = ["Not sent", "Retrying", "Recovered"].map((label) => mitigated.indexOf(`aria-label="${label} customers"`));
    assert.ok(at.every((index) => index >= 0), "a group per status");
    assert.deepEqual([...at].sort((x, y) => x - y), at, "groups in status order");
  });

  test("empty: no events shows Empty", () => {
    const out = text(render({ ...SAMPLE.incidentSample("investigating"), events: [] }));
    assert.ok(out.includes("No events yet"));
  });

  test("loading: main is aria-busy, primary disabled, skeletons", () => {
    const out = render({ loading: true });
    assert.match(out, /<main[^>]*aria-busy="true"/);
    assert.match(out, /<button[^>]*disabled[^>]*>[\s\S]*?Mark mitigated/);
    assert.ok(out.includes("Loading the timeline"));
  });

  test("in the browser: an event opens in place with who, when, phase, tool call and logs; the filter and the proposal row", async (t) => {
    let JSDOM;
    try {
      ({ JSDOM } = await import("jsdom"));
    } catch {
      t.skip("jsdom is not installed");
      return;
    }
    const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost/" });
    const { window } = dom;
    for (const [k, v] of Object.entries({ window, document: window.document, navigator: window.navigator, HTMLElement: window.HTMLElement, Node: window.Node, getComputedStyle: window.getComputedStyle.bind(window) })) {
      Object.defineProperty(globalThis, k, { value: v, configurable: true, writable: true });
    }
    window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
    globalThis.ResizeObserver ??= class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    const { createRoot } = await import("react-dom/client");
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    const opened = [];
    const actions = [];
    const show = (name) =>
      React.act(async () =>
        root.render(React.createElement(IncidentTimelineScreen, { ...SAMPLE.incidentSample(name), key: name, onOpen: (kind, id) => opened.push(`${kind}:${id}`), onAction: (action) => actions.push(action) })),
      );
    const toggleFor = (sentence) =>
      [...container.querySelectorAll("button[aria-expanded]")].find((button) => {
        const ids = (button.getAttribute("aria-labelledby") ?? "").split(" ");
        return ids.some((id) => document.getElementById(id)?.textContent.startsWith(sentence));
      });
    const click = (element) => React.act(async () => element.dispatchEvent(new window.MouseEvent("click", { bubbles: true })));
    try {
      await show("investigating");
      const cause = toggleFor("Matched the 401s");
      assert.ok(cause, "the cause step has a toggle");
      await click(cause);
      assert.equal(cause.getAttribute("aria-expanded"), "true");
      const region = document.getElementById(cause.getAttribute("aria-controls"));
      assert.ok(region, "aria-controls points at the open row");
      const detail = region.textContent;
      assert.ok(region.querySelector("dl"), "who, when and phase are a description list");
      for (const part of ["Who", "Payments agent, on its own", "When", "02:38 · +24m", "Phase", "Investigating", "match_errors_to_credentials", "Read 1,204 processor responses", "Logs · 3 of 1,204"]) assert.ok(detail.includes(part), part);
      assert.ok(!detail.includes("Payload"), "no payload on this event");
      assert.deepEqual(opened, ["event:e-cause"]);

      const failed = toggleFor("Payment run PR-2291 failed");
      await click(failed);
      assert.equal(cause.getAttribute("aria-expanded"), "false", "one open at a time");
      const failedDetail = document.getElementById(failed.getAttribute("aria-controls")).textContent;
      assert.ok(failedDetail.includes("Payload"), "payload when the event has one");
      assert.ok(failedDetail.includes("Logs · 3 lines"), "no logsTotal: the line count");
      await click(failed);
      assert.equal(container.querySelectorAll('[role="region"]').length, 0, "its chevron closes it");

      const people = [...container.querySelectorAll('[role="radio"]')].find((radio) => radio.textContent.includes("People 4"));
      await click(people);
      assert.equal(container.querySelectorAll('button[aria-expanded][aria-labelledby$="-sentence"]').length, 4, "only people's events");
      assert.ok(container.textContent.includes("Detected"), "markers stay");

      await click([...container.querySelectorAll("button")].find((button) => button.textContent.includes("Show all 386")));
      assert.deepEqual(actions, ["show-all-affected"]);

      await show("awaiting-approval");
      await click(toggleFor("Proposed: retry"));
      const review = [...container.querySelectorAll('[role="region"] button')].find((button) => button.textContent.includes("Review proposal"));
      assert.ok(review, "the proposal row opens in place with Review proposal");
      assert.doesNotMatch(review.className, /solid/, "outline, not a second solid primary");
    } finally {
      await React.act(async () => root.unmount());
      window.close();
    }
  });

  test("error: LoadError with the reference, title stays", () => {
    const out = text(render({ error: { title: "We couldn't load this incident", reference: "REQ-1" }, onRetry: () => {} }));
    assert.ok(out.includes("load this incident"));
    assert.ok(out.includes("REQ-1"));
    assert.ok(out.includes("Payment run PR-2291 failed"));
    assert.ok(!out.includes("Charges not sent"));
  });
});

describe("ActivityFeed variant agent: markers, actor kinds, Open", () => {
  const steps = [
    { id: "a", at: "2026-11-30T02:20:00", actor: { id: "pa", name: "Payments agent", kind: "agent", initials: "PA" }, sentence: "Retried the run", meta: "Payments agent · Agent" },
    { id: "s", at: "2026-11-30T02:14:00", actor: { id: "rs", name: "Run scheduler", kind: "system", initials: "RS" }, sentence: "The run failed", meta: "Run scheduler · System" },
    { id: "m", kind: "marker", at: "2026-11-30T02:14:00", label: "Detected", tone: "danger" },
  ];
  const feed = (props = {}) =>
    renderToStaticMarkup(React.createElement(ActivityFeed, { variant: "agent", events: steps, now: Date.parse("2026-11-30T03:00:00"), ...props }));

  test("a marker row shows its label and tone, and isn't counted as a step", () => {
    const out = feed();
    assert.ok(out.includes(">Detected<"));
    assert.ok(out.includes('data-tone="danger"'));
    assert.ok(out.includes("2 steps"));
  });

  test("onOpen adds Open to each step, named by the sentence; markers get none", () => {
    assert.ok(!feed().includes(">Open<"));
    const out = feed({ onOpen: () => {} });
    assert.equal([...out.matchAll(/>Open</g)].length, 2);
    assert.match(out, /aria-labelledby="[^"]*-open [^"]*-sentence"/);
  });

  test("expanded undefined keeps the Open button; null turns it into a chevron toggle with none open", () => {
    assert.equal([...feed({ onOpen: () => {} }).matchAll(/>Open</g)].length, 2, "undefined: today's Open");
    const out = feed({ onOpen: () => {}, expanded: null });
    assert.ok(!out.includes(">Open<"), "no visible Open text");
    const toggles = [...out.matchAll(/<button[^>]*aria-label="Open"[^>]*>/g)].map((match) => match[0]);
    assert.equal(toggles.length, 2);
    for (const toggle of toggles) {
      assert.match(toggle, /aria-expanded="false"/);
      assert.match(toggle, /aria-labelledby="[^"]*-open [^"]*-sentence"/);
      assert.ok(!toggle.includes("aria-controls"), "nothing to control while closed");
    }
    assert.ok(!out.includes('role="region"'));
  });

  test("expanded { id, content } opens that step in place: a region named by its sentence, controlled by its toggle", () => {
    const out = feed({ onOpen: () => {}, expanded: { id: "a", content: React.createElement("p", null, "Tool call and logs") } });
    assert.ok(out.includes("Tool call and logs"));
    const region = out.match(/<div id="([^"]+)"[^>]*role="region"[^>]*aria-labelledby="([^"]+)"/);
    assert.ok(region, "a region");
    assert.match(region[2], /-a-sentence$/);
    assert.match(out, new RegExp(`aria-expanded="true" aria-controls="${region[1]}"`));
    assert.equal([...out.matchAll(/aria-expanded="false"/g)].length, 1, "the other step stays closed");
    assert.match(out, /data-open="true"/);
  });

  test("actor kind sets the Avatar: a system is square", () => {
    const out = feed();
    assert.match(out, /square/i);
  });
});
