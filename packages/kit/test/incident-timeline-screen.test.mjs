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

  test("header line: SEV-1, Investigating, start time, live duration from now, owner", () => {
    const out = text(render());
    assert.ok(out.includes("SEV-1"));
    assert.ok(out.includes("Investigating"));
    assert.ok(out.includes("Started 02:14"));
    assert.ok(out.includes("Open 44m"), "02:14 to the sample's 02:58");
    assert.match(out, /Owner (PS )?Priya Shah/);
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

  test("impact strip: a Scoreboard named Impact with the four figures and a recovered meter", () => {
    const out = stage("mitigated");
    assert.ok(out.includes('aria-label="Impact"'));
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

  test("rail: Affected, Actions and Notes tabs with counts; Affected statuses in words", () => {
    const out = stage("mitigated");
    const plain = text(out);
    assert.ok(out.includes('aria-label="Incident details"'));
    for (const tab of ["Affected", "Actions", "Notes"]) assert.ok(plain.includes(tab), tab);
    assert.ok(plain.includes("Largest 8 of 386"));
    for (const word of ["Recovered", "Retrying", "Not sent"]) assert.ok(plain.includes(word), word);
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

  test("actor kind sets the Avatar: a system is square", () => {
    const out = feed();
    assert.match(out, /square/i);
  });
});
