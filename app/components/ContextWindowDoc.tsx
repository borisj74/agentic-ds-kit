"use client";

import { useEffect, useState } from "react";
import { ContextWindow, type ContextCompaction } from "agentic-ds-kit";
import { contextSegments as seg } from "@/lib/agent-demo.sample";
import { AgentDocFrame } from "./AgentDocFrame";
import agentDoc from "./AgentDoc.module.css";

const STATES = {
  normal: { used: 104_000, segments: seg(6_200, 9_800, 21_400, 58_600, 8_000) },
  warning: { used: 171_000, segments: seg(10_200, 16_100, 35_200, 96_400, 13_200) },
  full: { used: 200_000, segments: seg(11_900, 18_800, 41_200, 112_700, 15_400) },
} as const;

const noop = () => {};

const SUMMARY =
  "Asked for a Q3 churn summary. Pulled 1,240 cancellations, grouped them by plan and reason, and drafted the first two sections. Pricing came up as the top reason on the Team plan.";

/** After compaction: the old messages are now a short summary; everything else stays. */
const COMPACTED = { used: 79_000, segments: seg(10_200, 16_100, 35_200, 4_300, 13_200) };

type Phase = "near" | "compacting" | "compacted" | "undone";

/** The demo's beat: near limit, compacting, compacted, then Undo (ms after start). */
const BEAT: [Phase, number][] = [
  ["compacting", 1200],
  ["compacted", 3000],
  ["undone", 7000],
];

function useCompactionDemo() {
  const [phase, setPhase] = useState<Phase>("near");
  const [run, setRun] = useState(0);
  useEffect(() => {
    const timers = BEAT.map(([next, ms]) => window.setTimeout(() => setPhase((current) => (current === "undone" ? current : next)), ms));
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [run]);
  const compacted = phase === "compacted";
  const data = compacted ? COMPACTED : STATES.warning;
  const compaction: ContextCompaction | undefined =
    phase === "compacting" || compacted ? { status: compacted ? "compacted" : "compacting", before: STATES.warning.used, summary: SUMMARY } : undefined;
  return { run, data, compaction, undo: () => setPhase("undone"), replay: () => {
      setPhase("near");
      setRun((n) => n + 1);
    },
  };
}

export function ContextWindowDoc() {
  const demo = useCompactionDemo();
  return (
    <AgentDocFrame
      id="contextwindow"
      name="ContextWindow"
      lede="How full the prompt context is. Not a usage meter. Not Progress."
      summary="Near the limit, the thread compacts: earlier messages fold into a summary, the bar shrinks to its new fill and the freed tokens show. Undo brings the old context back. Variants shows normal, warning, full and compacted."
      preview={
        <div key={demo.run} className={agentDoc.stack}>
          <ContextWindow compact used={demo.data.used} limit={200_000} compaction={demo.compaction} onUndo={demo.undo} />
          <ContextWindow
            used={demo.data.used}
            limit={200_000}
            segments={demo.data.segments}
            compaction={demo.compaction}
            onUndo={demo.undo}
            onTrim={noop}
          />
        </div>
      }
      actions={[{ label: "Replay", icon: "RotateCcw", onClick: demo.replay }]}
      usage="ContextWindow is about one thread's prompt context. Plan usage is a different meter. Near limit and full are said in text and an icon, never colour alone. For a compaction, pass compaction with the count from before; once compacted, pass the new used and segments. To undo, clear compaction and put used back."
      code={`<ContextWindow
  used={79000}
  limit={200000}
  segments={segments}
  compaction={{ status: "compacted", before: 171000, summary }}
  onUndo={undoCompaction}
  onTrim={trimOldest}
/>`}
      variants={[
        {
          title: "Normal — 52% used",
          about: "Compact for a header; full card with what uses the space.",
          code: `<ContextWindow compact used={104000} limit={200000} />
<ContextWindow used={104000} limit={200000} segments={segments} onTrim={trim} />`,
          render: (
            <div className={agentDoc.stack}>
              <ContextWindow compact used={104_000} limit={200_000} />
              <ContextWindow used={104_000} limit={200_000} segments={STATES.normal.segments} onTrim={noop} />
            </div>
          ),
        },
        {
          title: "Warning — near limit (≥ 80%)",
          about: "warningAt (0.8) adds the Near limit badge and a warning line; Trim oldest turns outline.",
          code: `<ContextWindow used={171000} limit={200000} segments={segments} onTrim={trim} />`,
          render: (
            <div className={agentDoc.stack}>
              <ContextWindow compact used={171_000} limit={200_000} />
              <ContextWindow used={171_000} limit={200_000} segments={STATES.warning.segments} onTrim={noop} />
            </div>
          ),
        },
        {
          title: "Full",
          about: "At the limit the badge reads Full and the next turn drops the oldest messages.",
          code: `<ContextWindow used={200000} limit={200000} segments={segments} onTrim={trim} />`,
          render: (
            <div className={agentDoc.stack}>
              <ContextWindow compact used={200_000} limit={200_000} />
              <ContextWindow used={200_000} limit={200_000} segments={STATES.full.segments} onTrim={noop} />
            </div>
          ),
        },
        {
          title: "Compacting and compacted",
          about:
            "status compacting shimmers a status line in place of the near-limit notice (compact: a spinner) and holds Trim. Compacted shows the tokens freed, the count before and a collapsed summary row; onUndo adds Undo (icon-only with a tooltip in compact).",
          code: `<ContextWindow used={171000} limit={200000} segments={segments} compaction={{ status: "compacting", before: 171000 }} />
<ContextWindow compact used={79000} limit={200000} compaction={{ status: "compacted", before: 171000 }} onUndo={undo} />
<ContextWindow used={79000} limit={200000} segments={segments} compaction={{ status: "compacted", before: 171000, summary }} onUndo={undo} onTrim={trim} />`,
          render: (
            <div className={agentDoc.stack}>
              <ContextWindow
                used={171_000}
                limit={200_000}
                segments={STATES.warning.segments}
                compaction={{ status: "compacting", before: 171_000 }}
                onTrim={noop}
              />
              <ContextWindow compact used={79_000} limit={200_000} compaction={{ status: "compacted", before: 171_000 }} onUndo={noop} />
              <ContextWindow
                used={79_000}
                limit={200_000}
                segments={COMPACTED.segments}
                compaction={{ status: "compacted", before: 171_000, summary: SUMMARY }}
                onUndo={noop}
                onTrim={noop}
              />
            </div>
          ),
        },
        {
          title: "Loading, error and limit unknown",
          about: "loading shows skeletons; error offers Retry; without limit there is no percentage.",
          code: `<ContextWindow used={0} loading />
<ContextWindow used={0} error="Couldn't count tokens for this thread." onRetry={retry} />
<ContextWindow used={38400} />`,
          render: (
            <div className={agentDoc.stack}>
              <ContextWindow compact used={0} loading />
              <ContextWindow used={0} loading />
              <ContextWindow used={0} error="Couldn't count tokens for this thread." onRetry={noop} />
              <ContextWindow used={38_400} />
            </div>
          ),
        },
      ]}
    />
  );
}
