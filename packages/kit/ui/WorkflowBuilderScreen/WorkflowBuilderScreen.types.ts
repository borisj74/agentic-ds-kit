import type { Ref } from "react";
import type { SettingsPreferencesUser, SettingsPreferencesWorkspace } from "../SettingsPreferencesScreen/SettingsPreferencesScreen.types";

/** Draft (never published), Live (running on new events; read-only here) or Paused. */
export type WorkflowStatus = "draft" | "live" | "paused";

/** The library group a step comes from. */
export type WorkflowStepType = "trigger" | "agent" | "action" | "logic";

/** What a step does. Each kind has its own inspector fields and library entry. */
export type WorkflowStepKind =
  | "invoice-overdue"
  | "payment-failed"
  | "schedule"
  | "dunning"
  | "collections"
  | "refunds"
  | "send-email"
  | "create-task"
  | "update-customer"
  | "condition"
  | "wait"
  | "approval";

/** Configured, Needs setup (a required field is empty) or Error (it can't run as set up). */
export type WorkflowStepStatus = "configured" | "needs-setup" | "error";

/** How far an agent step may go without asking: AutonomyDial's stops (AUTONOMY_STOPS). */
export type WorkflowPermission = "ask" | "risk" | "tell" | "run";

/** One path out of a Condition step. */
export interface WorkflowBranch {
  id: string;
  /** What the path means, like "Paid" or "Not paid". The Badge says Yes or No before it. */
  label: string;
  outcome: "yes" | "no";
  steps: WorkflowStep[];
}

export interface WorkflowStep {
  id: string;
  type: WorkflowStepType;
  kind: WorkflowStepKind;
  /** The card title, like "Dunning agent retries". */
  name: string;
  /** One line under the name. Left out, it is written from config. */
  summary?: string;
  status: WorkflowStepStatus;
  /** Why it can't run (error) or what is missing (needs setup), in words. */
  error?: string;
  /** The inspector fields by key. Keys per kind are listed in the contract. */
  config?: Record<string, string | boolean>;
  /** Agent steps: how far the agent may go without asking. */
  permission?: WorkflowPermission;
  /** Condition steps: the Yes and No paths, side by side. */
  branches?: WorkflowBranch[];
}

export interface Workflow {
  id: string;
  name: string;
  status: WorkflowStatus;
  /** ISO 8601 time of the last save. */
  savedAt: string;
  /** The relative words, like "2 min ago". Left out, the exact time shows. */
  savedLabel?: string;
  /** The main path, top to bottom. The first step is the trigger. */
  steps: WorkflowStep[];
}

/** One step that stops Publish, with what to do. */
export interface WorkflowValidationIssue {
  stepId: string;
  message: string;
}

/** AgentTrail's step words: done, running, approval (waiting for a person), pending, failed. */
export type WorkflowTestStepStatus = "done" | "running" | "approval" | "pending" | "failed";

export interface WorkflowTestRun {
  /** running, waiting (for an approval), passed or failed. */
  status: "running" | "waiting" | "passed" | "failed";
  /** Links Open in Run / Handoffs. */
  runId?: string;
  /** The steps on the path the test took, in order. Steps on the other branch are left out. */
  steps: { stepId: string; status: WorkflowTestStepStatus; duration?: string; detail?: string }[];
}

/** Header menu (duplicate, version-history, delete with the workflow id) or a step deleted (delete-step with its id). */
export type WorkflowBuilderAction = "duplicate" | "version-history" | "delete" | "delete-step";

/** App nav rows, the Workflows crumb, an agent step's Agent permissions link, or the test run. */
export type WorkflowBuilderDestination =
  | "overview"
  | "agents"
  | "runs"
  | "workflows"
  | "tools"
  | "agent-permissions"
  | "run";

export interface WorkflowBuilderNavigateDetail {
  agentId?: string;
  runId?: string;
}

/** App nav brand. Same shape as SettingsPreferencesScreen. */
export type WorkflowBuilderWorkspace = SettingsPreferencesWorkspace;

/** Account row at the foot of the app nav. Same shape as SettingsPreferencesScreen. */
export type WorkflowBuilderUser = SettingsPreferencesUser;

export interface WorkflowBuilderScreenProps {
  /** The workflow being built. Sample Northwind Failed payment recovery when omitted. */
  workflow?: Workflow;
  /** The step open in the inspector. Left out, the screen keeps it. null closes the inspector. */
  selectedStepId?: string | null;
  /** (id | null) => void. Configure on a step, a validation or test run jump, or null when the inspector closes. */
  onSelectStep?: (id: string | null) => void;
  /** (workflow) => void. Every edit: add, move, duplicate or delete a step, or change its fields. Save it and pass it back. */
  onChange?: (workflow: Workflow) => void;
  /** () => void. Publish, when nothing needs setup. */
  onPublish?: () => void;
  /** () => void. Test run: start a test and pass its progress as testRun. */
  onTestRun?: () => void;
  /** (action, id) => void. The header menu with the workflow id, or delete-step with the step id. */
  onAction?: (action: WorkflowBuilderAction, id: string) => void;
  /** (destination, detail?) => void. App nav rows, the Workflows crumb, Agent permissions and Open in Run / Handoffs. */
  onNavigate?: (destination: WorkflowBuilderDestination, detail?: WorkflowBuilderNavigateDetail) => void;
  /** Steps that stop Publish. Left out, every step whose status is not configured is listed. */
  validation?: WorkflowValidationIssue[];
  /** The test run's step-by-step results. Set, the test run panel opens. */
  testRun?: WorkflowTestRun;
  workspace?: WorkflowBuilderWorkspace;
  user?: WorkflowBuilderUser;
  /** Header stays; the library and flow are Skeletons; main is aria-busy. */
  loading?: boolean;
  /** View only: no insert points, step menus or Publish, and the inspector fields are disabled. Live workflows are read-only. */
  readOnly?: boolean;
  /** On the root layout-shell. */
  className?: string;
  ref?: Ref<HTMLDivElement>;
}
