import type { Ref } from "react";
import type { KitIcon } from "../Button/lucideName";
import type { ApprovalCardAction, ApprovalCardFact, ApprovalCardRisk } from "../ApprovalCard/ApprovalCard.types";
import type { CommentMember, ThreadComment } from "../CommentThread/CommentThread.types";

/** How bad it is. Shown as a Badge in words: SEV-1 (solid danger), SEV-2 (warning), SEV-3 (neutral). */
export type IncidentSeverity = "sev1" | "sev2" | "sev3";

/** Where the incident is. Sets the status Badge and the header's one solid primary. */
export type IncidentStatus = "investigating" | "mitigated" | "resolved";

/** The page states in the contract (states.page), the stills the docs preview switches between. */
export type IncidentTimelinePageState = "default" | "loading" | "empty" | "awaiting-approval" | "mitigated" | "resolved" | "error";

/** A person on the incident: the owner, a task owner. */
export interface IncidentPerson {
  id: string;
  name: string;
  initials?: string;
  src?: string;
}

/** The incident itself. startedAt, mitigatedAt and resolvedAt put the phase markers on the timeline. */
export interface IncidentInfo {
  id: string;
  /** The payment run that failed, e.g. "PR-2291". For Open run. */
  runId: string;
  /** The page title, e.g. "Payment run PR-2291 failed". */
  title: string;
  severity: IncidentSeverity;
  status: IncidentStatus;
  /** When it was detected, as epoch ms or an ISO string. The Detected marker. */
  startedAt: number | string;
  /** The Mitigated marker. Mark mitigated sets it to the screen's clock when left out. */
  mitigatedAt?: number | string;
  /** The Resolved marker, and the end of the duration. */
  resolvedAt?: number | string;
  owner: IncidentPerson;
}

/** One figure in the impact strip. Values are formatted by you. */
export interface IncidentMetric {
  id: string;
  label: string;
  /** Formatted, e.g. "$312K". */
  value: string;
  /** What the value counts or compares to, e.g. "of 1,204 in PR-2291". */
  hint?: string;
  delta?: string;
  trend?: "up" | "down" | "flat";
  goodWhen?: "up" | "down";
  /** A bar toward a target in place of a sparkline, e.g. recovered of at risk. */
  meter?: { value: number; max: number; label: string };
}

/** An agent's tool call behind an event, shown in the Drawer as a kit ToolCallCard. */
export interface IncidentToolCall {
  name: string;
  summary?: string;
  status: "done" | "error";
  duration?: string;
  args?: unknown;
  result?: string | string[];
  error?: string | string[];
  attempt?: { n: number; max: number };
}

/** What the event Drawer shows beyond who and when. */
export interface IncidentEventDetail {
  facts?: { label: string; value: string }[];
  toolCall?: IncidentToolCall;
  /** The raw payload, shown as JSON in a kit CodeSnippet. */
  payload?: string;
  /** A short logs summary, a few lines, shown in a kit CodeSnippet titled "Logs · 3 lines". */
  logs?: string;
  /** How many log lines there are in all, when logs shows only some: the title reads "Logs · 3 of 1,204". */
  logsTotal?: number;
}

/** One thing that happened: a system event, an agent action, a person's action or a comment. */
export interface IncidentEvent {
  id: string;
  /** When, as epoch ms or an ISO string. */
  at: number | string;
  /** kind sets the rail marker: agent an info circle, person a neutral circle, system a neutral square. */
  actor: { id: string; name: string; kind: "system" | "agent" | "person"; initials?: string };
  /** One sentence: "Retried PR-2291, attempt 2 of 2: failed with 401". */
  sentence: string;
  /** Who in words, then where: "Payments agent · Agent · Payment runs". */
  meta: string;
  /** Why, or what came of it, in one plain line. */
  reason?: string;
  /** This event is the agent's proposal: Open shows the ApprovalCard. */
  proposalId?: string;
  detail?: IncidentEventDetail;
}

export type IncidentProposalStatus = "pending" | "approved" | "denied";

/** An agent's proposal that waits for a person, shown as the kit ApprovalCard in the Drawer. */
export interface IncidentProposal {
  id: string;
  /** The agent asking, e.g. "Payments agent". */
  agent: string;
  /** The question, e.g. "Retry 1,204 charges in batches of 200?". */
  title: string;
  description?: string;
  risk: ApprovalCardRisk;
  action: ApprovalCardAction;
  facts?: ApprovalCardFact[];
  status?: IncidentProposalStatus;
}

export type IncidentAffectedStatus = "not-sent" | "retrying" | "recovered" | "declined";

/** One affected customer in the Affected tab. */
export interface IncidentAffected {
  id: string;
  customer: string;
  /** How many of the customer's charges the run missed. */
  charges: number;
  /** In US dollars. */
  amount: number;
  status: IncidentAffectedStatus;
  /** Short muted text, e.g. "Card ending 4242". */
  meta?: string;
}

/** A follow-up task in the Actions tab. */
export interface IncidentTask {
  id: string;
  title: string;
  owner: IncidentPerson;
  /** Formatted, e.g. "Dec 4". */
  due?: string;
  done?: boolean;
}

/** The postmortem summary on top of a resolved incident. */
export interface IncidentPostmortem {
  /** One or two sentences. */
  summary: string;
  cause: string;
  impact: string;
  fix: string;
}

export type IncidentAction = "mark-mitigated" | "resolve" | "share-postmortem" | "complete-task" | "reopen-task" | "show-all-affected";

export type IncidentDestination = "overview" | "customers" | "invoices" | "subscriptions" | "agents" | "run" | "billing-ops";

export type IncidentOpenKind = "event" | "proposal";

export interface IncidentWorkspace {
  name: string;
  icon?: KitIcon;
}

export interface IncidentUser {
  id?: string;
  name: string;
  email?: string;
  src?: string;
}

export interface IncidentTimelineScreenProps {
  /** The incident. Sample PR-2291 when omitted. */
  incident?: IncidentInfo;
  /** The impact strip: charges not sent, at risk, customers affected, recovered so far. */
  metrics?: IncidentMetric[];
  /** Everything that happened, any order; shown newest first with the phase markers. [] shows Empty. */
  events?: IncidentEvent[];
  /** The agent proposal waiting for a person, if any. */
  proposal?: IncidentProposal | null;
  affected?: IncidentAffected[];
  /** How many customers in all, for the Affected list's group line ("Largest 8 of 386"). */
  affectedTotal?: number;
  /**
   * All affected customers, since `affected` holds only the largest rows. amount is in US dollars.
   * Gives the status counts line ("386 not sent · 0 retrying · 0 recovered · 0 declined"), each status
   * group's "Largest N of M", and the amount in the "378 more · $237,650" line.
   */
  affectedTotals?: { amount: number; byStatus: Record<IncidentAffectedStatus, number> };
  tasks?: IncidentTask[];
  comments?: ThreadComment[];
  members?: CommentMember[];
  /** Your comments get Edit and Delete in the Notes tab. */
  currentUserId?: string;
  /** Shown on top when the incident is resolved. */
  postmortem?: IncidentPostmortem | null;
  /** The clock at first render, epoch ms. The duration counts on from it. Default now (the sample's own time with sample data). */
  now?: number;
  /** The header's primary changed the status. The screen also moves on by itself. */
  onStatusChange?: (status: IncidentStatus) => void;
  onApprove?: (proposalId: string) => void;
  onDeny?: (proposalId: string) => void;
  /** An event or the proposal was opened in the Drawer. */
  onOpen?: (kind: IncidentOpenKind, id: string) => void;
  /**
   * mark-mitigated, resolve and share-postmortem from the header; complete-task and reopen-task with the
   * task id; show-all-affected from Show all under the Affected list (open the full list yourself).
   */
  onAction?: (action: IncidentAction, id?: string) => void;
  /** Comment in the Notes tab. The screen adds it to the thread. */
  onComment?: (body: string) => void;
  /** An app nav row, the breadcrumb, or Open run ({ runId }). */
  onNavigate?: (destination: IncidentDestination, detail?: { runId?: string }) => void;
  workspace?: IncidentWorkspace;
  user?: IncidentUser;
  loading?: boolean;
  /** The data failed to load: kit LoadError in place of the page body. */
  error?: { title: string; reference?: string } | null;
  onRetry?: () => void;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}
