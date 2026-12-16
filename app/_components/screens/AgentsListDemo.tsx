"use client";

import { useEffect, useRef, useState } from "react";
import { AgentsListScreen, type AgentsListAgent, type AgentsListFilter } from "agentic-ds-kit";
import type { ScreenState } from "@/lib/screens";
import { DEMO_USER } from "./demoUser";
import {
  SAMPLE_AGENTS,
  SAMPLE_AGENTS_FAILING,
} from "../../../packages/kit/ui/AgentsListScreen/agentsList.sample";

/** Filtered empty: Support triage is back on, so the Paused filter matches nothing. */
const NONE_PAUSED: AgentsListAgent[] = SAMPLE_AGENTS.map((agent) =>
  agent.status === "paused" ? { ...agent, status: "active" } : agent,
);

/** Owners with a photo (public/faces); the kit sample stays initials-only, since it ships without images.
    Alex Morgan shares the signed-in account's photo (DEMO_USER). */
const PHOTOS: Record<string, string> = {
  "Dana Whit": "/faces/iris-okafor.jpg",
  [DEMO_USER.name]: DEMO_USER.src,
};

const withPhotos = (agents: AgentsListAgent[]): AgentsListAgent[] =>
  agents.map((agent) =>
    PHOTOS[agent.owner.name] ? { ...agent, owner: { ...agent.owner, src: PHOTOS[agent.owner.name] } } : agent,
  );

const AGENTS: Partial<Record<ScreenState, AgentsListAgent[]>> = {
  "needs-attention": withPhotos(SAMPLE_AGENTS_FAILING),
  "filtered-empty": withPhotos(NONE_PAUSED),
};

const DEFAULT_AGENTS = withPhotos(SAMPLE_AGENTS);

/** The live Agents list screen with its sample agents, in one of its page states. */
export function AgentsListDemo({ state }: { state: ScreenState }) {
  const [selected, setSelected] = useState<string | null>(state === "drawer-open" ? "collections" : null);
  const [filter, setFilter] = useState<AgentsListFilter>(state === "filtered-empty" ? "paused" : "all");
  const root = useRef<HTMLDivElement>(null);
  /* Create agent and New agent setup: the screen keeps the Modal and the setup Drawer itself, so the demo
     presses Templates once it mounts, and for setup then picks the Dunning starter. */
  useEffect(() => {
    if (state !== "create-agent" && state !== "new-agent-setup") return;
    const templates = Array.from(root.current?.querySelectorAll("button") ?? []).find((b) => b.textContent === "Templates");
    templates?.click();
    if (state !== "new-agent-setup") return;
    /* The Modal mounts in a portal after this render, so look for the starter for a few frames. */
    let frame = 0;
    let tries = 0;
    const pick = () => {
      const dunning = Array.from(document.querySelectorAll<HTMLButtonElement>("[role=dialog] button")).find((b) =>
        b.textContent?.startsWith("Dunning"),
      );
      if (dunning) dunning.click();
      else if (tries++ < 30) frame = window.requestAnimationFrame(pick);
    };
    frame = window.requestAnimationFrame(pick);
    return () => window.cancelAnimationFrame(frame);
  }, [state]);
  return (
    <AgentsListScreen
      user={DEMO_USER}
      key={state}
      ref={root}
      agents={AGENTS[state] ?? DEFAULT_AGENTS}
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
