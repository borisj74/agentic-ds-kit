"use client";

import { RunningNow } from "agentic-ds-kit";
import type { RunningNowItem } from "agentic-ds-kit";
import styles from "./ComponentDoc.module.css";
import agentDoc from "./AgentDoc.module.css";
import { AgentDocFrame } from "./AgentDocFrame";
import { useDemoPlay } from "./useDemoPlay";
import { RUNNING_NOW_ITEMS } from "@/lib/agent-demo.sample";

const [BILLING, DOCS, FLAKY, MIGRATE, DEPS] = RUNNING_NOW_ITEMS;
const MIGRATE_RUNNING: RunningNowItem = { ...MIGRATE, activity: "planning a column drop", status: "running" };
const MIGRATE_WAITING: RunningNowItem = { ...MIGRATE, activity: "waiting for OK to drop a column" };
const FLAKY_FAILED: RunningNowItem = { ...FLAKY, activity: "3 tests failed", status: "failed" };
/** The picked board: one needs you, one failed, three running. The component sorts them. */
const BOARD: RunningNowItem[] = [BILLING, DOCS, FLAKY_FAILED, MIGRATE_WAITING, DEPS];
const ALL_FINE: RunningNowItem[] = [BILLING, DOCS, DEPS];
const SIDEBAR: RunningNowItem[] = [...BOARD, { id: "lint", name: "Lint fixes", activity: "fixing 12 files", status: "running", elapsed: "00:12" }];

// The preview plays live: every run is fine, then Migrate DB stops for an OK and moves up as a Needs you
// chip, then Flaky test hunt fails and its cross draws in. The first frame loads still.
const PLAY_FRAMES: RunningNowItem[][] = [
  [BILLING, DOCS, FLAKY, MIGRATE_RUNNING, DEPS],
  [BILLING, DOCS, FLAKY, MIGRATE_WAITING, DEPS],
  BOARD,
];

const noop = () => {};
/** The picked board's widths: 576 for a header, 390 for a phone. The kit component fills its frame. */
const WIDE = agentDoc.frameDrawerLg;
const PHONE = styles.frameSm;

export function RunningNowDoc() {
  const play = useDemoPlay(PLAY_FRAMES, 1600);

  return (
    <AgentDocFrame
      id="runningnow"
      name="RunningNow"
      lede="Many agents, small. Not AgentMonitor. Not AgentFleet."
      summary="Exceptions first: Needs you and Failed lead as chips, and running agents fold into one quiet line of name and clock. Shown at 576 and 390. Replay plays Migrate DB stopping for an OK."
      preview={
        <div className={agentDoc.stack}>
          <RunningNow key={`wide-${play.run}`} className={WIDE} items={play.frame} maxVisible={5} onSelect={noop} onShowAll={noop} />
          <RunningNow key={`phone-${play.run}`} className={PHONE} items={play.frame} maxVisible={5} onSelect={noop} onShowAll={noop} />
        </div>
      }
      actions={[{ label: "Replay", icon: "Play", onClick: play.replay }]}
      usage="RunningNow lives in app chrome. It sorts what needs the person first: waiting, then failed, then running, keeping your order inside each group. Hover or focus a running name for what it does. Each item links to its agent; open one in an AgentMonitor. Never nest a monitor in the strip."
      code={'<RunningNow items={items} onSelect={openAgent} onShowAll={openList} onStop={stopAgent} />'}
      variants={[
        {
          title: "Exceptions first — 576 and 390",
          about:
            "Needs you and Failed each get a chip with a kit Badge sm soft. Below a 30rem strip the activity moves under the name and the quiet line wraps between agents, never inside a name.",
          code: `<RunningNow items={items} maxVisible={5} onSelect={openAgent} onShowAll={openList} />`,
          render: (
            <div className={agentDoc.stack}>
              <RunningNow className={WIDE} items={BOARD} maxVisible={5} onSelect={noop} onShowAll={noop} />
              <RunningNow className={PHONE} items={BOARD} maxVisible={5} onSelect={noop} onShowAll={noop} />
            </div>
          ),
        },
        {
          title: "All fine — one quiet line",
          about: "Nothing needs the person, so there are no chips: in a row the label and the quiet line share one line.",
          code: `<RunningNow items={items} onSelect={openAgent} />`,
          render: (
            <div className={agentDoc.stack}>
              <RunningNow className={WIDE} items={ALL_FINE} onSelect={noop} />
              <RunningNow className={PHONE} items={ALL_FINE} onSelect={noop} />
            </div>
          ),
        },
        {
          title: "With Stop",
          about:
            "onStop adds an icon-only Stop named \"Stop <name>\": beside a Needs you chip, never inside its button, and after each clock in the quiet line. Failed runs have nothing to stop.",
          code: `<RunningNow items={items} maxVisible={5} onSelect={openAgent} onStop={stopAgent} />`,
          render: (
            <div className={agentDoc.stack}>
              <RunningNow className={WIDE} items={BOARD} maxVisible={5} onSelect={noop} onStop={noop} />
              <RunningNow className={PHONE} items={BOARD} maxVisible={5} onSelect={noop} onStop={noop} />
            </div>
          ),
        },
        {
          title: "Overflow — row and stack",
          about:
            "maxVisible (3 for row, 4 for stack) counts after the sort, so exceptions show first. The rest is \"N more\" at the end of the quiet line; View all sits on the label line. stack always has the narrow look, for a sidebar.",
          code: `<RunningNow items={items} onSelect={openAgent} onShowAll={openList} />
<RunningNow layout="stack" items={items} onSelect={openAgent} onShowAll={openList} />`,
          render: (
            <div className={agentDoc.stack}>
              <RunningNow className={WIDE} items={SIDEBAR} onSelect={noop} onShowAll={noop} />
              <RunningNow className={PHONE} layout="stack" items={SIDEBAR} onSelect={noop} onShowAll={noop} />
            </div>
          ),
        },
        {
          title: "Empty — quiet",
          about: "No items: one quiet line with the count at 0. idleText says when the last run was, without the count or the icon.",
          code: `<RunningNow items={[]} />
<RunningNow items={[]} idleText="Idle · last run 2h ago" />`,
          render: (
            <div className={agentDoc.stack}>
              <RunningNow className={WIDE} items={[]} />
              <RunningNow className={PHONE} items={[]} idleText="Idle · last run 2h ago" />
            </div>
          ),
        },
        {
          title: "Loading",
          about: "loading shows skeleton lines and marks the strip aria-busy.",
          code: `<RunningNow items={[]} loading />`,
          render: (
            <div className={agentDoc.stack}>
              <RunningNow className={WIDE} items={[]} loading />
              <RunningNow className={PHONE} layout="stack" items={[]} loading />
            </div>
          ),
        },
      ]}
    />
  );
}
