/**
 * The live-demo layer: the story player (beat order, pause keeps the time left, dispose), the story
 * builder (beats carry the patches before them), streamSteps, and the two pilot screens' `simulate`
 * (a page state renders its still; "live" renders the first beat on the server). Runs against the
 * built kit (dist): build first (npm run build -w agentic-ds-kit). CSS imports are stubbed.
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

let story;
let React;
let renderToStaticMarkup;
let IncidentTimelineScreen;
let AgentChatWorkspaceScreen;

before(async () => {
  story = await import("../dist/ui/shared/story.js");
  React = await import("react");
  ({ renderToStaticMarkup } = await import("react-dom/server"));
  ({ IncidentTimelineScreen } = await import("../dist/ui/IncidentTimelineScreen/IncidentTimelineScreen.js"));
  ({ AgentChatWorkspaceScreen } = await import("../dist/ui/AgentChatWorkspaceScreen/AgentChatWorkspaceScreen.js"));
});

/** A fake clock: set and clear timers by hand, advance time explicitly. */
function fakeTimers() {
  let now = 0;
  let seq = 0;
  const pending = new Map();
  return {
    timers: {
      set: (run, ms) => {
        const id = ++seq;
        pending.set(id, { run, at: now + ms });
        return id;
      },
      clear: (id) => pending.delete(id),
      now: () => now,
    },
    advance(ms) {
      const until = now + ms;
      for (;;) {
        const next = [...pending.entries()].sort((a, b) => a[1].at - b[1].at)[0];
        if (!next || next[1].at > until) break;
        pending.delete(next[0]);
        now = next[1].at;
        next[1].run();
      }
      now = until;
    },
    get pending() {
      return pending.size;
    },
  };
}

describe("story player", () => {
  test("plays beats in order after their delays and stops at the last", () => {
    const clock = fakeTimers();
    const seen = [];
    const player = story.createStoryPlayer([0, 100, 200, 50], (index) => seen.push(index), 0, clock.timers);
    player.play();
    clock.advance(99);
    assert.deepEqual(seen, []);
    clock.advance(1);
    assert.deepEqual(seen, [1]);
    clock.advance(250);
    assert.deepEqual(seen, [1, 2, 3]);
    assert.equal(clock.pending, 0);
  });

  test("pause keeps the time left; play picks up from there", () => {
    const clock = fakeTimers();
    const seen = [];
    const player = story.createStoryPlayer([0, 100, 100], (index) => seen.push(index), 0, clock.timers);
    player.play();
    clock.advance(60);
    player.pause();
    clock.advance(1000);
    assert.deepEqual(seen, []);
    player.play();
    clock.advance(39);
    assert.deepEqual(seen, []);
    clock.advance(1);
    assert.deepEqual(seen, [1]);
  });

  test("dispose clears the timer and play does nothing after it", () => {
    const clock = fakeTimers();
    const seen = [];
    const player = story.createStoryPlayer([0, 100], (index) => seen.push(index), 0, clock.timers);
    player.play();
    player.dispose();
    player.play();
    clock.advance(500);
    assert.deepEqual(seen, []);
    assert.equal(clock.pending, 0);
  });

  test("starts from a given beat", () => {
    const clock = fakeTimers();
    const seen = [];
    const player = story.createStoryPlayer([0, 100, 100, 100], (index) => seen.push(index), 2, clock.timers);
    player.play();
    clock.advance(100);
    assert.deepEqual(seen, [3]);
  });
});

describe("createStory and streamSteps", () => {
  test("each beat carries the patches before it", () => {
    const built = story.createStory(
      [
        { id: "a", after: 0, props: { x: 1, y: 1 } },
        { id: "b", after: 10, props: { y: 2 } },
        { id: "c", after: 10, props: { z: 3 } },
      ],
      () => ({}),
    );
    assert.deepEqual(built.beats.map((beat) => beat.props), [{ x: 1, y: 1 }, { x: 1, y: 2 }, { x: 1, y: 2, z: 3 }]);
  });

  test("streamSteps grows a few words at a time and ends on the whole text", () => {
    const steps = story.streamSteps("one two three four five six seven", 3);
    assert.deepEqual(steps, ["one two three", "one two three four five six", "one two three four five six seven"]);
    assert.deepEqual(story.streamSteps("short"), ["short"]);
  });
});

describe("screens: simulate", () => {
  const render = (Screen, props) => renderToStaticMarkup(React.createElement(Screen, props));

  test("IncidentTimelineScreen: a page state renders its still", () => {
    const resolved = render(IncidentTimelineScreen, { simulate: "resolved" });
    assert.match(resolved, /Resolved in/);
    assert.match(resolved, /Share postmortem/);
    const waiting = render(IncidentTimelineScreen, { simulate: "awaiting-approval" });
    assert.match(waiting, /Review proposal/);
  });

  test("IncidentTimelineScreen: live renders the first beat on the server, counts at zero", () => {
    const out = render(IncidentTimelineScreen, { simulate: "live" });
    assert.match(out, /Mark mitigated/);
    assert.doesNotMatch(out, /Review proposal/);
    assert.doesNotMatch(out, /1,204<\/span>/);
  });

  test("IncidentTimelineScreen: the story's data wins over data props", () => {
    const out = render(IncidentTimelineScreen, { simulate: "resolved", events: [] });
    assert.doesNotMatch(out, /No events yet/);
  });

  test("AgentChatWorkspaceScreen: page states and the first live beat", () => {
    assert.match(render(AgentChatWorkspaceScreen, { simulate: "awaiting-approval" }), /Send 12 reminder emails\?/);
    const live = render(AgentChatWorkspaceScreen, { simulate: "live" });
    assert.match(live, /Reading Acme(&#x27;|')s open invoices/);
    assert.doesNotMatch(live, /Send 12 reminder emails\?/);
  });

  test("Scorecard: the value text stays whole for assistive tech", () => {
    const out = render(IncidentTimelineScreen, { simulate: "default" });
    assert.match(out, /1,204/);
  });
});
