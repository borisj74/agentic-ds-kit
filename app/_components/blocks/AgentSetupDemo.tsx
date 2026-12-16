"use client";

import { useEffect, useRef, useState } from "react";
import { AgentSetup, type AgentSetupDryRun, type AgentSetupPart, type SetupTask } from "agentic-ds-kit";
import styles from "./BlockDemo.module.css";
import { DemoActions } from "../../components/DemoActions";
import {
  AGENT_SETUP_AUTONOMY,
  AGENT_SETUP_DRY_RUN,
  AGENT_SETUP_LIMITS,
  AGENT_SETUP_RERUN_ACTIONS,
  AGENT_SETUP_SENTENCE,
  AGENT_SETUP_SETTINGS_SUMMARY,
  AGENT_SETUP_TASKS,
} from "@/lib/blocks/agent-setup.sample";

const RUN_MS = 900;

/** Writes a field's new value back into the sentence parts. */
function withValue(parts: AgentSetupPart[], id: string, value: unknown): AgentSetupPart[] {
  return parts.map((part) => (typeof part !== "string" && part.id === id ? ({ ...part, value } as AgentSetupPart) : part));
}

/**
 * AgentSetup with the sample Dunning agent. Fields edit in place, a field change or Run again re-runs
 * the dry run (new rows rise in, Rehearse ticks off again), and Replay plays that from the start. The
 * first load is still.
 */
export function AgentSetupDemo() {
  const [sentence, setSentence] = useState(AGENT_SETUP_SENTENCE);
  const [limits, setLimits] = useState(AGENT_SETUP_LIMITS);
  const [dryRun, setDryRun] = useState<AgentSetupDryRun>(AGENT_SETUP_DRY_RUN);
  const [tasks, setTasks] = useState<SetupTask[]>(AGENT_SETUP_TASKS);
  const [running, setRunning] = useState(false);
  const [live, setLive] = useState(false);
  const [status, setStatus] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const rehearse = (state: SetupTask["status"]) =>
    setTasks((current) => current.map((task) => (task.id === "rehearse" ? { ...task, status: state } : task)));

  const runAgain = (fresh: boolean) => {
    clearTimeout(timer.current);
    setRunning(true);
    rehearse("current");
    if (fresh) setDryRun(AGENT_SETUP_DRY_RUN);
    setStatus("Dry run running");
    timer.current = setTimeout(() => {
      setDryRun({
        ...AGENT_SETUP_DRY_RUN,
        counts: { ...AGENT_SETUP_DRY_RUN.counts, all: 49, send: 32 },
        actions: [...AGENT_SETUP_RERUN_ACTIONS, ...AGENT_SETUP_DRY_RUN.actions],
      });
      setRunning(false);
      rehearse("done");
      setStatus("Dry run passed: 49 invoices, 1 new reminder");
    }, RUN_MS);
  };

  return (
    <>
      <AgentSetup
        title="Dunning agent"
        badge={live ? "Live" : "Draft"}
        description="New agent for Northwind Ledger · started from the Dunning template by Priya Shah"
        sentence={sentence}
        limits={limits}
        onFieldChange={(id, value) => {
          setSentence((parts) => withValue(parts, id, value));
          setLimits((parts) => withValue(parts, id, value));
          runAgain(false);
        }}
        moreSettings={<p>Replies go to billing@northwind.example. No emails between 18:00 and 08:00 London. Friendly tone.</p>}
        moreSettingsSummary={AGENT_SETUP_SETTINGS_SUMMARY}
        autonomyOptions={AGENT_SETUP_AUTONOMY}
        dryRun={dryRun}
        dryRunning={running}
        onRunDryRun={() => runAgain(false)}
        onShowMore={(filter) => setStatus(`Would load more ${filter} rows`)}
        onEditWording={(id) => setStatus(`Edit wording for ${id}`)}
        setupDescription="Every step is done and the dry run passed."
        tasks={tasks}
        onTaskAction={(id) => setStatus(`Open ${id}`)}
        onTurnOn={() => {
          setLive(true);
          setStatus("Dunning agent is on");
        }}
        turnOnNote="You can pause it any time from Agents."
      />
      <DemoActions actions={[{ label: "Replay", icon: "Play", onClick: () => { setLive(false); runAgain(true); } }]} />
      <p role="status" className={styles.srOnly}>
        {status}
      </p>
    </>
  );
}
