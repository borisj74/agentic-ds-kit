import type { Ref } from "react";
import type { AvatarTone } from "../Avatar/Avatar.types";
import type { KitIcon } from "../Button/lucideName";
import type { SettingsPreferencesUser, SettingsPreferencesWorkspace } from "../SettingsPreferencesScreen/SettingsPreferencesScreen.types";

/** Where an agent stands. Active and Needs attention are switched on; Paused is off; a Draft has never been turned on. */
export type AgentsListStatus = "active" | "paused" | "needs-attention" | "draft";

/** How a run ended, or that it is still going. */
export type AgentsListRunResult = "succeeded" | "failed" | "running";

/** The status filter above the list. Active counts every agent that is on, Needs attention included. */
export type AgentsListFilter = "all" | "active" | "paused" | "needs-attention";

/** What an agent may do: on its own, after asking, or not at all. */
export type AgentsListPermissionLevel = "auto" | "ask" | "never";

/** One of the agent's recent runs, newest first in `recentRuns`. */
export interface AgentsListRun {
  id: string;
  /** What the run did, like "Retried 14 failed payments". */
  title: string;
  /** When, shown as given, like "12 min ago". */
  when: string;
  result: AgentsListRunResult;
  /** How long it took, shown as given, like "2m 10s". */
  duration?: string;
}

export interface AgentsListAgent {
  id: string;
  name: string;
  /** One line on what it does, like "Retries failed payments and sends reminders". */
  job: string;
  /** Lucide icon for the agent. Bot when omitted. */
  icon?: KitIcon;
  status: AgentsListStatus;
  /** The person who answers for the agent. tone is their Avatar fallback tint; left out, it is picked from the name. */
  owner: { name: string; email?: string; src?: string; tone?: AvatarTone };
  /** The model it runs on, shown as given, like "Balanced". */
  model?: string;
  /** When it was made, shown as given, like "Created Mar 4". */
  created?: string;
  /** The latest run. Left out: Never run. */
  lastRun?: {
    /** Shown as given, like "12 min ago". */
    when: string;
    /** Epoch ms, for sorting by last run. */
    at: number;
    result: AgentsListRunResult;
    /** Opens Run / Handoffs for this run from the drawer. */
    runId?: string;
  };
  /** Runs that succeeded over the last 7 days, 0 to 100. Left out: no runs. */
  successRate?: number;
  /** Spend this month in US dollars. */
  cost?: number;
  /** Drawer stats. runs is this month's count; avgTime is shown as given, like "1m 40s". */
  stats?: { runs: number; avgTime: string };
  recentRuns?: AgentsListRun[];
  /** A plan that waits for review; the drawer links it to Plan review. */
  pendingPlan?: { id: string; title: string; steps: number; proposedAt: string };
  /** The permissions summary in the drawer; Edit permissions opens Agent permissions. */
  permissions?: { id: string; label: string; level: AgentsListPermissionLevel }[];
  /** What is wrong, in one sentence. With status needs-attention it puts a warning Alert above the list. */
  issue?: string;
}

/** A row menu choice. Pause shows for an agent that is on, Resume for one that is off. */
export type AgentsListAction = "open" | "runs" | "permissions" | "pause" | "resume" | "duplicate" | "delete";

/** App nav rows, then the pages the drawer links to. */
export type AgentsListDestination =
  | "overview"
  | "agents"
  | "runs"
  | "workflows"
  | "tools"
  | "run"
  | "plan"
  | "permissions";

/** Which agent, run or plan a link is about. */
export interface AgentsListNavigateDetail {
  agentId?: string;
  runId?: string;
  planId?: string;
}

/** App nav brand: same shape as SettingsPreferencesScreen's workspace. */
export type AgentsListWorkspace = SettingsPreferencesWorkspace;

/** Account row at the foot of the app nav: same shape as SettingsPreferencesScreen's user. */
export type AgentsListUser = SettingsPreferencesUser;

export interface AgentsListScreenProps {
  /** Every agent in the workspace. Sample Northwind billing agents when omitted. */
  agents?: AgentsListAgent[];
  /** The agent open in the detail drawer. Left out, the screen keeps it. null closes the drawer. */
  selectedId?: string | null;
  /** (id | null) => void. A row opens, or the drawer closes. */
  onSelect?: (id: string | null) => void;
  /** (id, on) => void. The on/off Switch, Pause and Resume. */
  onToggle?: (id: string, on: boolean) => void;
  /** (templateId?) => void. Create agent in the New agent setup Drawer: the starter id it came from ("dunning", "collections", "refunds", "invoice-intake"), or none for Blank. The new agent shows in the list as a Draft. */
  onCreate?: (templateId?: string) => void;
  /** (id, action) => void. A row menu choice; Delete fires after the confirm. */
  onAction?: (id: string, action: AgentsListAction) => void;
  /** (destination, detail?) => void. App nav, Templates, and the drawer links to Run / Handoffs, Plan review and Agent permissions. */
  onNavigate?: (destination: AgentsListDestination, detail?: AgentsListNavigateDetail) => void;
  /** The status filter. Left out, the screen keeps it. */
  filter?: AgentsListFilter;
  /** (filter) => void */
  onFilterChange?: (filter: AgentsListFilter) => void;
  workspace?: AgentsListWorkspace;
  user?: AgentsListUser;
  /** Header and filters stay; the counts and rows are Skeletons. */
  loading?: boolean;
  /** No agents yet, with New agent and Templates. Also shown when agents is []. */
  empty?: boolean;
  /** On the root layout-shell. */
  className?: string;
  ref?: Ref<HTMLDivElement>;
}
