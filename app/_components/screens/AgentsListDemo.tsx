"use client";

import { useEffect, useRef, useState } from "react";
import { AgentsListScreen, type AgentsListAgent, type AgentsListFilter } from "agentic-ds-kit";
import type { ScreenState } from "@/lib/screens";
import {
  SAMPLE_AGENTS,
  SAMPLE_AGENTS_FAILING,
} from "../../../packages/kit/ui/AgentsListScreen/agentsList.sample";

/** Filtered empty: Support triage is back on, so the Paused filter matches nothing. */
const NONE_PAUSED: AgentsListAgent[] = SAMPLE_AGENTS.map((agent) =>
  agent.status === "paused" ? { ...agent, status: "active" } : agent,
);

const AGENTS: Partial<Record<ScreenState, AgentsListAgent[]>> = {
  "needs-attention": SAMPLE_AGENTS_FAILING,
  "filtered-empty": NONE_PAUSED,
};

/** The live Agents list screen with its sample agents, in one of its page states. */
export function AgentsListDemo({ state }: { state: ScreenState }) {
  const [selected, setSelected] = useState<string | null>(state === "drawer-open" ? "collections" : null);
  const [filter, setFilter] = useState<AgentsListFilter>(state === "filtered-empty" ? "paused" : "all");
  const root = useRef<HTMLDivElement>(null);
  /* Create agent: the screen keeps the Modal itself, so the demo presses Templates once it mounts. */
  useEffect(() => {
    if (state !== "create-agent") return;
    const templates = Array.from(root.current?.querySelectorAll("button") ?? []).find((b) => b.textContent === "Templates");
    templates?.click();
  }, [state]);
  return (
    <AgentsListScreen
      key={state}
      ref={root}
      agents={AGENTS[state] ?? SAMPLE_AGENTS}
      selectedId={selected}
      onSelect={setSelected}
      filter={filter}
      onFilterChange={setFilter}
      loading={state === "loading"}
      empty={state === "empty"}
      onToggle={() => undefined}
      onCreate={() => undefined}
      onAction={() => undefined}
      onNavigate={() => undefined}
    />
  );
}
