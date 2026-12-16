import type { ApprovalCardAction } from "../ApprovalCard/ApprovalCard.types";
import type { RunLanesAgent, RunLanesTask } from "../RunLanes/RunLanes.types";
import type { SettingsPreferencesUser, SettingsPreferencesWorkspace } from "../SettingsPreferencesScreen/SettingsPreferencesScreen.types";

export type RunHandoffsRunStatus = "running" | "waiting" | "done" | "failed" | "stopped";

export interface RunHandoffsRun {
  /** The page title, like "Ship the billing fix". */
  title: string;
  status: RunHandoffsRunStatus;
  /** RunLanes tasks: cards, the approval gate, and the start and end marks. */
  tasks: RunLanesTask[];
}

/** One lane per agent; a person (You) has `person`. Same shape as RunLanes agents. */
export type RunHandoffsAgent = RunLanesAgent;

export type RunHandoffState = "needs-you" | "waiting" | "handed-over" | "in-progress" | "failed";

export interface RunHandoff {
  id: string;
  /** Agent ids. */
  from: string;
  to: string;
  /** What changed hands, like "Patch v2" or "Approve deploy". */
  what: string;
  /** needs-you highlights the row; its detail, when given, shows as the decision card at the top. */
  state: RunHandoffState;
  /** Shown as given, like "14:07:16". */
  at: string;
  /** RunLanes task ids this handoff links; the row's chevron opens the last one in the lanes. A needs-you row lists its gate. */
  taskIds?: string[];
  /** needs-you only: the decision card above the lanes (a compact ApprovalCard). No detail, no card. */
  detail?: RunHandoffDetail;
}

/** The decision card for a needs-you handoff. */
export interface RunHandoffDetail {
  /** The question, like "Deploy to production?". */
  title: string;
  /** One line on why it waits on you. */
  description: string;
  /** Exactly what runs on Approve: a command or a diff, as ApprovalCard shows it. */
  action: ApprovalCardAction;
}

/** App nav brand: same shape as SettingsPreferencesScreen's workspace. */
export type RunHandoffsWorkspace = SettingsPreferencesWorkspace;

/** Account row at the foot of the app nav: same shape as SettingsPreferencesScreen's user. */
export type RunHandoffsUser = SettingsPreferencesUser;

export type RunHandoffsDestination = "overview" | "agents" | "runs" | "workflows" | "tools";

export interface RunHandoffsScreenProps {
  /** The run. Sample run when omitted. */
  run?: RunHandoffsRun;
  /** Lanes, top to bottom. Sample agents when omitted. */
  agents?: RunHandoffsAgent[];
  /** Newest first. Sample handoffs when omitted. */
  handoffs?: RunHandoff[];
  /** (handoffId) => void. Approve on the decision card, or in the popover of the gate it lists. */
  onApprove?: (handoffId: string) => void;
  /** (handoffId) => void. Reject on the decision card, or in the popover of the gate it lists. */
  onReject?: (handoffId: string) => void;
  /** () => void. Stop run in the header, after its AlertDialog. */
  onStop?: () => void;
  /** (taskId | null) => void. A card or gate opened (or closed) in the lanes. */
  onSelectTask?: (taskId: string | null) => void;
  /** (destination) => void. App nav rows. */
  onNavigate?: (destination: RunHandoffsDestination) => void;
  /** App nav brand. Example workspace when omitted. */
  workspace?: RunHandoffsWorkspace;
  /** Account row at the foot of the app nav. Example person when omitted. */
  user?: RunHandoffsUser;
  /** Skeleton lanes and table rows. */
  loading?: boolean;
  /** No handoffs yet. Also shown when handoffs is []. */
  empty?: boolean;
  /** On the root layout-shell. */
  className?: string;
}
