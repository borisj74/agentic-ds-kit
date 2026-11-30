import type { Ref } from "react";
import type { AgentPlanStatus, AgentPlanStep } from "../AgentPlan/AgentPlan.types";
import type { AgentTrailStep } from "../AgentTrail/AgentTrail.types";
import type { ApprovalCardAction, ApprovalCardFact, ApprovalCardRisk, ApprovalCardStatus } from "../ApprovalCard/ApprovalCard.types";
import type { ChatMessage, ChatStep } from "../Chat/Chat.types";
import type { SettingsPreferencesUser, SettingsPreferencesWorkspace } from "../SettingsPreferencesScreen/SettingsPreferencesScreen.types";

/** One chat in the conversation list. */
export interface AgentChatWorkspaceConversation {
  id: string;
  /** What the chat is about, like "Acme Logistics · overdue invoices". */
  title: string;
  /** The agent in the chat. Its Avatar leads the row. */
  agent: { name: string; initials?: string; src?: string };
  /** The last line of the chat, under the title. */
  preview?: string;
  /** Relative time of the last message, shown as given, like "2m" or "Yesterday". */
  lastActivity: string;
  /** Messages you have not read. Shown as "3 new" when nothing needs approval. */
  unread?: number;
  /** The agent waits for your OK in this chat. Shown as an "Approval" Badge (warning); wins over unread. */
  needsApproval?: boolean;
}

/** The agent's plan for the open chat, shown in the decision dock above the thread. */
export interface AgentChatWorkspacePlan {
  /** AgentPlan title, like "Collect Acme's 12 overdue invoices". */
  title: string;
  steps: AgentPlanStep[];
  /** draft: Approve plan is the view's one solid primary. running and failed follow currentStepId. */
  status: AgentPlanStatus;
  /** running: the step that runs now. failed: the step that stopped. */
  currentStepId?: string;
  /** Mono note in the plan footer, like "accepted 09:14". */
  footerNote?: string;
}

/** The OK the agent asks for before a side effect, shown in the decision dock. */
export interface AgentChatWorkspaceApproval {
  /** The question, like "Send 12 reminder emails?". */
  title: string;
  description?: string;
  risk?: ApprovalCardRisk;
  /** Exactly what will run: a command or a diff. */
  action: ApprovalCardAction;
  /** What will happen and why the risk is what it is, in words. */
  facts?: ApprovalCardFact[];
  /** Anything but pending is one resolved line. Left out, the screen keeps it: Approve and Deny set it. */
  status?: ApprovalCardStatus;
  /** Resolved line, like "you". */
  resolvedBy?: string;
  /** Resolved line, like "just now". */
  resolvedAt?: string;
}

/** One invoice in the Invoices tab. */
export interface AgentChatWorkspaceInvoice {
  id: string;
  /** Like "INV-2041". */
  number: string;
  /** Due date in words, like "Oct 14". */
  due: string;
  /** Preformatted amount, like "$6,400.00". */
  amount: string;
  status: "overdue" | "due" | "paid";
  /** Overdue only: days past the due date. */
  daysOverdue?: number;
}

/** What the right panel shows about the open chat. */
export interface AgentChatWorkspaceContext {
  /** The customer, like "Acme Logistics". The panel heading. */
  name: string;
  /** Customer tab rows, like { label: "Balance due", value: "$48,210.00" }. */
  customer: { label: string; value: string }[];
  invoices: AgentChatWorkspaceInvoice[];
  /** Run log tab. Left out, the log follows the plan's steps. */
  runLog?: AgentTrailStep[];
}

/** A failed step, as a danger Alert in the decision dock. */
export interface AgentChatWorkspaceError {
  title: string;
  description?: string;
}

/** App nav brand: same shape as SettingsPreferencesScreen's workspace. */
export type AgentChatWorkspaceWorkspace = SettingsPreferencesWorkspace;

/** Account row at the foot of the app nav: same shape as SettingsPreferencesScreen's user. */
export type AgentChatWorkspaceUser = SettingsPreferencesUser;

export type AgentChatWorkspaceDestination = "overview" | "chats" | "agents" | "runs" | "workflows" | "customers" | "invoices";

export type AgentChatWorkspaceContextTab = "customer" | "invoices" | "run-log";

/** The page states in the contract (states.page): what `simulate` can show still. */
export type AgentChatWorkspacePageState = "default" | "loading" | "empty" | "thinking" | "awaiting-approval" | "approved" | "error";

export interface AgentChatWorkspaceScreenProps {
  /** The chat list. Sample Northwind chats when omitted. */
  conversations?: AgentChatWorkspaceConversation[];
  /** The open chat. Left out, the screen keeps it, starting with the first chat. */
  selectedConversationId?: string;
  /** (id) => void. A chat was picked in the list. */
  onSelectConversation?: (id: string) => void;
  /** The open chat's thread. Sample Acme Logistics thread when omitted. */
  messages?: ChatMessage[];
  /** The agent's plan in the decision dock. Leave it out for a chat without one. */
  plan?: AgentChatWorkspacePlan;
  /** The waiting or resolved OK in the decision dock. */
  approval?: AgentChatWorkspaceApproval;
  /** The right panel. Sample Acme Logistics context when omitted. */
  context?: AgentChatWorkspaceContext;
  /** Open context tab. Left out, the screen keeps it, starting on Customer. */
  contextTab?: AgentChatWorkspaceContextTab;
  /** (tab) => void */
  onContextTabChange?: (tab: AgentChatWorkspaceContextTab) => void;
  /** The agent is working on an answer: the thread shows the thinking state and Send becomes Stop. */
  thinking?: boolean;
  /** While thinking: a live step list in place of the thinking animation. */
  thinkingSteps?: ChatStep[];
  /** A failed step: a danger Alert at the top of the decision dock. */
  error?: AgentChatWorkspaceError;
  /** (text) => void. The composer. */
  onSend?: (text: string) => void;
  /** () => void. Stop while thinking. */
  onStop?: () => void;
  /** () => void. New chat. */
  onNewChat?: () => void;
  /** () => void. Approve plan on a draft plan. */
  onAcceptPlan?: () => void;
  /** () => void. Approve on the waiting OK. */
  onApprove?: () => void;
  /** () => void. Deny on the waiting OK. */
  onDeny?: () => void;
  /** (stepId) => void. Retry on the failed step. */
  onRetryStep?: (stepId: string) => void;
  /** (stepId) => void. Skip on a running or failed step. */
  onSkipStep?: (stepId: string) => void;
  /** () => void. Stop on a running plan. */
  onStopPlan?: () => void;
  /** () => void. Deny on a draft plan, beside Approve plan. Left out, the plan shows no Deny. */
  onDenyPlan?: () => void;
  /** App nav brand. Example workspace when omitted. */
  workspace?: AgentChatWorkspaceWorkspace;
  /** Account row at the foot of the app nav. Example person when omitted. */
  user?: AgentChatWorkspaceUser;
  /** (destination) => void. App nav rows. */
  onNavigate?: (destination: AgentChatWorkspaceDestination) => void;
  /** Skeletons for the chat list, the thread and the context; the composer is disabled. */
  loading?: boolean;
  /** No chats yet: the list says so, the thread opens on a guided start, the context is empty. Also shown when conversations is []. */
  empty?: boolean;
  /**
   * Demo only. "live" plays the sample story (the question lands, lookups run side by side, the answer
   * streams, the plan arrives and runs, the OK docks and is approved) and holds the last beat; a page
   * state id shows that state still. The story's sample data wins over data props; callbacks still
   * fire. Reduced motion shows the end at once.
   */
  simulate?: "live" | AgentChatWorkspacePageState;
  /** Demo only. Holds the live story on its current beat; false plays on from there. */
  simulatePaused?: boolean;
  /** Demo only. The live story reached its last beat. */
  onSimulateEnd?: () => void;
  /** On the root layout-shell. */
  className?: string;
  ref?: Ref<HTMLDivElement>;
}
