import type { ActivityEvent } from "../ActivityFeed/ActivityFeed.types";
import type { BadgeTone } from "../Badge/Badge.types";
import type { ListViewItem } from "../ListView/ListView.types";
import { AGENT_STATUS_WORD, toAgentStatus, type AgentStatus } from "../shared/agentStatus";
import type { AgentOverviewAgent, AgentOverviewEvent, AgentOverviewFilter } from "./AgentOverview.types";

/** Pure helpers behind AgentOverview: what each area shows. No React here. */

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

export const AGENT_OVERVIEW_FILTERS: AgentOverviewFilter[] = ["all", "needs-you", "running", "failed"];

export const FILTER_LABEL: Record<AgentOverviewFilter, string> = {
  all: "All",
  running: "Running",
  "needs-you": "Needs you",
  failed: "Failed",
};

/** The approve / reject choices for a waiting event that has no exact action. */
export const DECISION_APPROVE = "approve";
export const DECISION_REJECT = "reject";

/** Row action ids (ListView primaryAction). */
export const ACTION_REVIEW = "review";
export const ACTION_ASK = "ask";

/** Events that were active after `since`: open ones, or ones that ended after it. */
export function eventsSince(events: AgentOverviewEvent[], since: number, now: number): AgentOverviewEvent[] {
  return events.filter((event) => (event.end ?? now) >= since);
}

/** "2h 15m", "40m", "just now". */
export function formatAgo(ms: number): string {
  if (ms < MINUTE) return "just now";
  const hours = Math.floor(ms / HOUR);
  const minutes = Math.floor((ms % HOUR) / MINUTE);
  if (!hours) return `${minutes}m`;
  return minutes ? `${hours}h ${minutes}m` : `${hours}h`;
}

/** "07:30": 24-hour clock in the viewer's zone. */
export function formatClock(at: number): string {
  return new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(at);
}

/** The agent's status: its own, else from its latest event, else queued. */
export function statusOf(agent: AgentOverviewAgent, events: AgentOverviewEvent[]): AgentStatus {
  if (agent.status) return toAgentStatus(agent.status);
  let latest: AgentOverviewEvent | undefined;
  for (const event of events) {
    if (event.agentId !== agent.id) continue;
    if (!latest || event.start >= latest.start) latest = event;
  }
  return latest ? toAgentStatus(latest.status) : "queued";
}

export function matchesFilter(status: AgentStatus, filter: AgentOverviewFilter): boolean {
  return filter === "all" || status === filter;
}

/** Counts shown in the filter's segment labels (and so in their accessible names). */
export function filterCounts(agents: AgentOverviewAgent[], events: AgentOverviewEvent[]): Record<AgentOverviewFilter, number> {
  const statuses = agents.map((agent) => statusOf(agent, events));
  const count = (filter: AgentOverviewFilter) => statuses.filter((status) => matchesFilter(status, filter)).length;
  return { all: agents.length, running: count("running"), "needs-you": count("needs-you"), failed: count("failed") };
}

/** Open waiting events, oldest first. The first is the Needs you card; the rest are counted. */
export function requestsFor(events: AgentOverviewEvent[]): AgentOverviewEvent[] {
  return events.filter((event) => event.status === "waiting" && event.end === undefined).sort((a, b) => a.start - b.start);
}

/** Lead line: "Since 08:30 · 1 needs you, 2 failed, 1 done". Zero counts are left out. */
export function leadLine(agents: AgentOverviewAgent[], events: AgentOverviewEvent[], since: number): string {
  const statuses = agents.map((agent) => statusOf(agent, events));
  const count = (status: AgentStatus) => statuses.filter((item) => item === status).length;
  const parts = LEAD_ORDER.map((status) => [count(status), LEAD_WORD[status]] as const)
    .filter(([n]) => n > 0)
    .map(([n, word]) => `${n} ${word}`);
  const tally = parts.length ? parts.join(", ") : `${agents.length} ${agents.length === 1 ? "agent" : "agents"}`;
  return `Since ${formatClock(since)} · ${tally}`;
}

const LEAD_ORDER: AgentStatus[] = ["needs-you", "failed", "running", "done"];
const LEAD_WORD: Partial<Record<AgentStatus, string>> = {
  "needs-you": "needs you",
  failed: "failed",
  running: "running",
  done: "done",
};

/** What a row says after the status word when the agent has no `now` line. */
function fallbackNow(status: AgentStatus, openRequestAgent: boolean): string | undefined {
  if (status === "needs-you") return openRequestAgent ? "Waiting on you · request above" : "Waiting on you";
  return undefined;
}

export interface AgentOverviewRow {
  item: Omit<ListViewItem, "icon">;
  status: AgentStatus;
}

/**
 * All agents rows as ListView items: the status icon, the name, the status word with one fact,
 * the cost, and one action from the status (Review for failed, Ask for running, none otherwise;
 * a waiting agent points to the Needs you card instead of repeating Approve).
 */
export function rowsFor(
  agents: AgentOverviewAgent[],
  events: AgentOverviewEvent[],
  filter: AgentOverviewFilter,
  openRequestAgentId: string | undefined,
  handlers: { review: boolean; ask: boolean },
): AgentOverviewRow[] {
  return agents
    .map((agent) => ({ agent, status: statusOf(agent, events) }))
    .filter(({ status }) => matchesFilter(status, filter))
    .map(({ agent, status }) => {
      const subs = agent.subAgents?.length;
      const fact = agent.now ?? fallbackNow(status, agent.id === openRequestAgentId);
      const parts = [AGENT_STATUS_WORD[status], fact, subs ? `${subs} sub-${subs === 1 ? "agent" : "agents"}` : undefined];
      const action =
        status === "failed" && handlers.review
          ? { id: ACTION_REVIEW, label: "Review", actionLabel: `Review ${agent.name}` }
          : status === "running" && handlers.ask
            ? { id: ACTION_ASK, label: "Ask", actionLabel: `Ask ${agent.name}`, icon: "MessageCircle" }
            : undefined;
      return {
        status,
        item: {
          id: agent.id,
          primary: agent.name,
          secondary: parts.filter(Boolean).join(" · "),
          meta: agent.cost,
          primaryAction: action,
        },
      };
    });
}

const RAIL_VERB: Record<AgentStatus, string> = {
  queued: "queued",
  running: "is running",
  "needs-you": "asks:",
  paused: "paused",
  done: "finished",
  failed: "failed on",
};

const RAIL_TONE: Record<AgentStatus, BadgeTone> = {
  queued: "neutral",
  running: "info",
  "needs-you": "warning",
  paused: "neutral",
  done: "success",
  failed: "danger",
};

/** The Since rail: events since the last visit as ActivityFeed history rows, newest first. */
export function railFor(agents: AgentOverviewAgent[], events: AgentOverviewEvent[], since: number, now: number): ActivityEvent[] {
  const name = new Map(agents.map((agent) => [agent.id, agent.name]));
  return eventsSince(events, since, now)
    .slice()
    .sort((a, b) => (b.end ?? b.start) - (a.end ?? a.start))
    .map((event): ActivityEvent => {
      const status = toAgentStatus(event.status);
      const object = status === "needs-you" ? (event.ask ?? event.title) : event.title;
      return {
        id: event.id,
        type: "run",
        actor: { id: event.agentId, name: name.get(event.agentId) ?? event.agentId },
        verb: RAIL_VERB[status],
        object,
        at: event.end ?? event.start,
        detail: event.summary?.[0],
        status: { label: AGENT_STATUS_WORD[status], tone: RAIL_TONE[status] },
      };
    });
}

/** Lanes for the Timeline view: under a filter, only agents with that status keep a lane. */
export function lanesFor(
  agents: AgentOverviewAgent[],
  events: AgentOverviewEvent[],
  filter: AgentOverviewFilter,
): { agents: AgentOverviewAgent[]; tasks: AgentOverviewEvent[] } {
  if (filter === "all") return { agents, tasks: events };
  const kept = agents.filter((agent) => matchesFilter(statusOf(agent, events), filter));
  const ids = new Set(kept.map((agent) => agent.id));
  return { agents: kept, tasks: events.filter((event) => ids.has(event.agentId)) };
}

/** The latest event of an agent with this status, by when it ended (or started). */
function latestWith(agentId: string, events: AgentOverviewEvent[], status: AgentOverviewEvent["status"]) {
  let latest: AgentOverviewEvent | undefined;
  for (const event of events) {
    if (event.agentId !== agentId || event.status !== status) continue;
    if (!latest || (event.end ?? event.start) >= (latest.end ?? latest.start)) latest = event;
  }
  return latest;
}

/** One failed agent in the Triage card: what stopped, why and when, and its next steps. */
export interface AgentOverviewFailedRow {
  agentId: string;
  name: string;
  /** "Tax checker stopped at 3 of 44 invoices": the name, then the agent's `now` line. */
  title: string;
  /** "Rate lookup timed out · 10:38 · $0.31 so far". */
  detail: string;
  /** The failed event Retry is for. */
  eventId?: string;
  retryLabel?: string;
}

/** The one quiet line under the failures: the latest settled agent, how many more, how many run. */
export interface AgentOverviewQuiet {
  lead?: { agentId: string; name: string; status: AgentStatus; text: string };
  more: number;
  running: number;
}

/**
 * Triage: failed agents first (each with its reason and time), then one quiet line for the rest.
 * Agents that need you are left out of both: the Needs you card has them.
 */
export function triageFor(
  agents: AgentOverviewAgent[],
  events: AgentOverviewEvent[],
): { failed: AgentOverviewFailedRow[]; quiet: AgentOverviewQuiet } {
  const withStatus = agents.map((agent) => ({ agent, status: statusOf(agent, events) }));
  const failed = withStatus
    .filter(({ status }) => status === "failed")
    .map(({ agent }): AgentOverviewFailedRow => {
      const event = latestWith(agent.id, events, "failed");
      const when = event ? formatClock(event.end ?? event.start) : undefined;
      const reason = event?.summary?.[0] ?? event?.title;
      return {
        agentId: agent.id,
        name: agent.name,
        title: agent.now ? `${agent.name} ${agent.now}` : `${agent.name} failed`,
        detail: [reason, when, agent.cost ? `${agent.cost} so far` : undefined].filter(Boolean).join(" · "),
        eventId: event?.id,
        retryLabel: agent.retryLabel,
      };
    });
  const rest = withStatus.filter(({ status }) => status !== "failed" && status !== "needs-you");
  const settledAt = (agentId: string) => {
    const event = latestWith(agentId, events, "done");
    return event ? (event.end ?? event.start) : -Infinity;
  };
  const done = rest.filter(({ status }) => status === "done").sort((a, b) => settledAt(b.agent.id) - settledAt(a.agent.id));
  const pick = done[0] ?? rest.find(({ status }) => status === "running") ?? rest[0];
  const lead = pick
    ? {
        agentId: pick.agent.id,
        name: pick.agent.name,
        status: pick.status,
        text: [AGENT_STATUS_WORD[pick.status].toLowerCase(), pick.agent.now].filter(Boolean).join(" · "),
      }
    : undefined;
  return {
    failed,
    quiet: { lead, more: Math.max(0, rest.length - 1), running: withStatus.filter(({ status }) => status === "running").length },
  };
}

/** The Since rail capped to the latest `limit` events (0 shows all), and how many were left out. */
export function capRail(rail: ActivityEvent[], limit: number): { events: ActivityEvent[]; earlier: number } {
  if (limit <= 0 || rail.length <= limit) return { events: rail, earlier: 0 };
  return { events: rail.slice(0, limit), earlier: rail.length - limit };
}

/** Line under the rail title: "Latest 3 · 4 earlier", or how many events when none are left out. */
export function railNote(shown: number, earlier: number): string {
  if (earlier > 0) return `Latest ${shown} · ${earlier} earlier`;
  return `${shown} ${shown === 1 ? "event" : "events"}`;
}
