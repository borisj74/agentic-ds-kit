"use client";

import { useState, type ReactNode } from "react";
import { RunningNow } from "agentic-ds-kit";
import type { RunningNowItem } from "agentic-ds-kit";
import { CodeBlock } from "./CodeBlock";
import styles from "./ComponentDoc.module.css";
import agentDoc from "./AgentDoc.module.css";
import { DocTabList } from "./DocTabList";
import { DocNotes } from "./DocNotes";
import { DemoActions } from "./DemoActions";
import { useDemoPlay } from "./useDemoPlay";
import { RUNNING_NOW_ITEMS } from "@/lib/agent-demo.sample";

const ITEMS = RUNNING_NOW_ITEMS;

const WAITING = [ITEMS[0], ITEMS[3], ITEMS[1]];
const MIXED: RunningNowItem[] = [
  ITEMS[0],
  { id: "flaky", name: "Flaky test hunt", activity: "3 tests failed", status: "failed", elapsed: "05:31" },
  ITEMS[1],
];

// Master preview plays live: runs come and go, and Flaky test hunt fails, so its cross draws in.
// RunningNow has no done mark: a finished run leaves the strip.
const PLAY_FRAMES: RunningNowItem[][] = [
  [ITEMS[0], ITEMS[1], ITEMS[2]],
  [ITEMS[0], ITEMS[2], ITEMS[4]],
  [ITEMS[0], { ...ITEMS[2], activity: "3 tests failed", status: "failed" }, ITEMS[4]],
  [ITEMS[0], { ...ITEMS[2], activity: "3 tests failed", status: "failed" }, ITEMS[4], ITEMS[3]],
];

const noop = () => {};

const VARIANT_DOCS: { title: string; about: string; code: string; render: ReactNode }[] = [
  {
    title: "Several running — row, 2 more",
    about: "row wraps chips for a header. Past maxVisible (3) the rest is said on the label line as \"2 more · View all\", which calls onShowAll.",
    code: `<RunningNow items={items} onSelect={openAgent} onShowAll={openList} />`,
    render: <RunningNow className={styles.frameFull} items={ITEMS} onSelect={noop} onShowAll={noop} />,
  },
  {
    title: "One awaiting approval — row",
    about: "A waiting item says \"Needs you ·\" in caution text before why; a failed one says \"Failed ·\". Status is always a visible word plus colour.",
    code: `<RunningNow items={items} onSelect={openAgent} />`,
    render: <RunningNow className={styles.frameFull} items={WAITING} onSelect={noop} />,
  },
  {
    title: "With Stop",
    about: "onStop adds an icon-only Stop to running and waiting items, named \"Stop <name>\". It sits beside the item, not inside its button.",
    code: `<RunningNow items={items} onSelect={openAgent} onStop={stopAgent} />`,
    render: (
      <div className={agentDoc.row}>
        <RunningNow className={styles.frameFull} items={MIXED} onSelect={noop} onStop={noop} />
        <RunningNow className={styles.frameSm} layout="stack" items={WAITING} onSelect={noop} onStop={noop} />
      </div>
    ),
  },
  {
    title: "Mixed running and failed — stack",
    about: "stack lists one line each for a sidebar, up to 4, then \"+N more running · View all\".",
    code: `<RunningNow layout="stack" items={items} onSelect={openAgent} onShowAll={openList} />`,
    render: (
      <div className={agentDoc.row}>
        <RunningNow className={styles.frameSm} layout="stack" items={MIXED} onSelect={noop} />
        <RunningNow className={styles.frameSm} layout="stack" items={ITEMS} onSelect={noop} onShowAll={noop} />
      </div>
    ),
  },
  {
    title: "Empty — quiet",
    about: "No items: one quiet line with the count at 0. idleText says when the last run was, without the count or the icon.",
    code: `<RunningNow items={[]} />
<RunningNow items={[]} idleText="Idle · last run 2h ago" />`,
    render: (
      <div className={agentDoc.row}>
        <RunningNow items={[]} />
        <RunningNow items={[]} idleText="Idle · last run 2h ago" />
      </div>
    ),
  },
  {
    title: "Loading — row and stack",
    about: "loading shows skeleton chips or lines and marks the strip aria-busy.",
    code: `<RunningNow items={[]} loading />
<RunningNow layout="stack" items={[]} loading />`,
    render: (
      <div className={agentDoc.row}>
        <RunningNow items={[]} loading />
        <RunningNow className={styles.frameSm} layout="stack" items={[]} loading />
      </div>
    ),
  },
];

export function RunningNowDoc() {
  const [tab, setTab] = useState<"preview" | "variants">("preview");
  const play = useDemoPlay(PLAY_FRAMES, 1400);

  return (
    <div>
      <header className={styles.hero}>
        <h2 className={styles.heroTitle}>RunningNow</h2>
        <p className={styles.lede}>Many agents, small. Not AgentMonitor. Not AgentFleet.</p>
      </header>

      <section className={styles.master} aria-labelledby="runningnow-master">
        <div className={styles.masterHeader}>
          <h2 id="runningnow-master" className={styles.masterTitle}>
            Master
          </h2>
          <p className={styles.masterSummary}>A row of chips for a header. Variants shows the stack for a sidebar.</p>
          <DocTabList value={tab} onChange={(id) => setTab(id as "preview" | "variants")} />
        </div>

        {tab === "preview" ? (
          <div role="tabpanel" aria-label="Preview">
            <div className={styles.layout}>
              <div className={styles.canvas}>
                <div className={styles.canvasStack}>
                  <RunningNow key={play.run} className={styles.frameFull} layout="row" items={play.frame} onSelect={noop} onShowAll={noop} />
                  <DemoActions actions={[{ label: "Replay", icon: "Play", onClick: play.replay }]} />
                </div>
              </div>
            </div>
            <DocNotes>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  RunningNow lives in app chrome. Each item links to its agent; open one in an AgentMonitor. Never nest a
                  monitor in the strip.
                </p>
              </div>
              <CodeBlock code={'<RunningNow layout="row" items={items} onSelect={openAgent} onShowAll={openList} />'} />
            </DocNotes>
          </div>
        ) : (
          <div className={styles.variants} role="tabpanel" aria-label="Variants">
            {VARIANT_DOCS.map((doc) => (
              <section key={doc.title} className={styles.example}>
                <h2 className={styles.exampleTitle}>{doc.title}</h2>
                <div className={styles.exampleCanvas}>{doc.render}</div>
                <div>
                  <h3 className={styles.usageTitle}>Usage</h3>
                  <p className={styles.usageBody}>{doc.about}</p>
                </div>
                <CodeBlock code={doc.code} />
              </section>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
