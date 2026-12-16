"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore, type KeyboardEvent as ReactKeyboardEvent } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  BellRing,
  Bot,
  CalendarClock,
  Check,
  CircleAlert,
  CircleCheck,
  CircleDashed,
  CirclePause,
  CirclePlay,
  Copy,
  CreditCard,
  Ellipsis,
  Eye,
  FileClock,
  FilePen,
  GitBranch,
  HandCoins,
  History,
  Hourglass,
  LayoutGrid,
  ListTodo,
  Mail,
  Menu,
  MousePointerClick,
  Play,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
  Undo2,
  Upload,
  UserCheck,
  UserPen,
  Workflow as WorkflowIcon,
  X,
  type LucideIcon,
} from "lucide-react";
import { AgentTrail } from "../AgentTrail";
import type { AgentTrailStep } from "../AgentTrail/AgentTrail.types";
import { Alert } from "../Alert";
import { AlertDialog } from "../AlertDialog";
import { AutonomyDial } from "../AutonomyDial";
import { Badge } from "../Badge";
import type { BadgeTone } from "../Badge/Badge.types";
import { Button } from "../Button";
import type { KitIcon } from "../Button/lucideName";
import { Drawer } from "../Drawer";
import { DropdownMenu } from "../DropdownMenu";
import type { DropdownMenuGroup } from "../DropdownMenu";
import { Empty } from "../Empty";
import { Field } from "../Field";
import { IconButton } from "../IconButton";
import { Input } from "../Input";
import { ListView } from "../ListView";
import { NumberInput } from "../NumberInput";
import type { ListViewItem } from "../ListView/ListView.types";
import { PageHeader } from "../PageHeader";
import { Select } from "../Select";
import { SetupGuide } from "../SetupGuide";
import type { SetupTask } from "../SetupGuide/SetupGuide.types";
import { AppNav, type AppNavGroup } from "../shared/appNav";
import { cx } from "../shared/cx";
import { nisthaAttr } from "../shared/inspect";
import { Skeleton } from "../Skeleton";
import { Switch } from "../Switch";
import { Textarea } from "../Textarea";
import { Toast } from "../Toast";
import {
  SAMPLE_WORKFLOW,
  SAMPLE_WORKFLOW_USER,
  SAMPLE_WORKFLOW_WORKSPACE,
} from "./workflowBuilder.sample";
import type {
  Workflow,
  WorkflowBranch,
  WorkflowBuilderDestination,
  WorkflowBuilderNavigateDetail,
  WorkflowBuilderScreenProps,
  WorkflowPermission,
  WorkflowStatus,
  WorkflowStep,
  WorkflowStepKind,
  WorkflowStepStatus,
  WorkflowStepType,
  WorkflowValidationIssue,
} from "./WorkflowBuilderScreen.types";
import styles from "./WorkflowBuilderScreen.module.css";

/* Below a --grid-breakpoint-* value, read at runtime so the screen follows the token. */
function belowQuery(token: string, fallback: string): string {
  const value = getComputedStyle(document.documentElement).getPropertyValue(token).trim();
  return `(width < ${value || fallback})`;
}

function useBelow(token: string, fallback: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const query = window.matchMedia(belowQuery(token, fallback));
      query.addEventListener("change", onChange);
      return () => query.removeEventListener("change", onChange);
    },
    () => window.matchMedia(belowQuery(token, fallback)).matches,
    () => false,
  );
}

/* The shared Northwind app nav, with Workflows under Agents. */
const NAV: AppNavGroup[] = [
  { rows: [
    { id: "overview", label: "Overview", icon: LayoutGrid },
    { id: "agents-menu", label: "Agents", icon: Bot, items: [
      { id: "agents", label: "All agents" },
      { id: "runs", label: "Runs" },
      { id: "workflows", label: "Workflows" },
      { id: "tools", label: "Tools" },
    ] },
  ] },
];

type Look = { label: string; tone: BadgeTone; icon: KitIcon };

/** Workflow status in words with a tone and an icon: never colour alone. */
const WORKFLOW_STATUS: Record<WorkflowStatus, Look> = {
  draft: { label: "Draft", tone: "neutral", icon: FilePen },
  live: { label: "Live", tone: "success", icon: CirclePlay },
  paused: { label: "Paused", tone: "neutral", icon: CirclePause },
};

/** Step status in words with a tone and an icon. */
const STEP_STATUS: Record<WorkflowStepStatus, Look> = {
  configured: { label: "Configured", tone: "success", icon: CircleCheck },
  "needs-setup": { label: "Needs setup", tone: "warning", icon: CircleDashed },
  error: { label: "Error", tone: "danger", icon: CircleAlert },
};

/** A Condition's paths: Yes and No in words, beside the path's own label. */
const OUTCOME: Record<WorkflowBranch["outcome"], Look> = {
  yes: { label: "Yes", tone: "success", icon: Check },
  no: { label: "No", tone: "neutral", icon: X },
};

const TYPE_WORD: Record<WorkflowStepType, string> = { trigger: "Trigger", agent: "Agent", action: "Action", logic: "Logic" };

/** The type word on a step row: logic steps say what they are (Condition, Wait, Approval). */
function typeWord(step: WorkflowStep): string {
  return step.type === "logic" ? LIBRARY[step.kind].name : TYPE_WORD[step.type];
}

/* A count in words at the start of a sentence, like "Two steps need setup". */
const NUMBER_WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
const GROUPS: { id: WorkflowStepType; label: string }[] = [
  { id: "trigger", label: "Triggers" },
  { id: "agent", label: "Agents" },
  { id: "action", label: "Actions" },
  { id: "logic", label: "Logic" },
];

/** The step library: every kind, its group, its default name and what it does. */
const LIBRARY: Record<WorkflowStepKind, { type: WorkflowStepType; name: string; icon: LucideIcon; description: string }> = {
  "invoice-overdue": { type: "trigger", name: "Invoice overdue", icon: FileClock, description: "An invoice is past due" },
  "payment-failed": { type: "trigger", name: "Payment failed", icon: CreditCard, description: "A card payment is declined" },
  schedule: { type: "trigger", name: "Schedule", icon: CalendarClock, description: "On a set day and time" },
  dunning: { type: "agent", name: "Dunning agent", icon: BellRing, description: "Retries and sends reminders" },
  collections: { type: "agent", name: "Collections agent", icon: HandCoins, description: "Opens a case for a balance" },
  refunds: { type: "agent", name: "Refunds agent", icon: Undo2, description: "Checks and issues refunds" },
  "send-email": { type: "action", name: "Send email", icon: Mail, description: "Email from a template" },
  "create-task": { type: "action", name: "Create task", icon: ListTodo, description: "Assign a task to a person" },
  "update-customer": { type: "action", name: "Update customer", icon: UserPen, description: "Change a customer field" },
  condition: { type: "logic", name: "Condition", icon: GitBranch, description: "Split into Yes and No paths" },
  wait: { type: "logic", name: "Wait", icon: Hourglass, description: "Pause for a few days" },
  approval: { type: "logic", name: "Approval", icon: UserCheck, description: "A person signs off first" },
};

const KINDS = Object.keys(LIBRARY) as WorkflowStepKind[];

/** What a connector meets at one end: a card (port on its border), another connector's line, or nothing. */
type LinkEdge = "card" | "line" | "none";
const PEOPLE = ["Alex Morgan", "Dana Whit", "Priya Shah"];

/** The inspector fields per kind. Required fields left empty make a step Needs setup. */
interface FieldDef {
  key: string;
  label: string;
  control: "select" | "input" | "number" | "switch" | "textarea";
  options?: string[];
  required?: boolean;
  hint?: string;
  initial?: string | boolean;
}

const AGENT_FIELDS: FieldDef[] = [
  { key: "instructions", label: "Instructions", control: "textarea", required: true },
  { key: "notify", label: "Tell me after each try", control: "switch", hint: "An inbox note when a retry fails", initial: true },
];

const FIELDS: Record<WorkflowStepKind, FieldDef[]> = {
  "invoice-overdue": [
    { key: "days", label: "Days overdue", control: "number", required: true, initial: "7" },
    { key: "segment", label: "Customers", control: "select", options: ["All customers", "Enterprise", "Self-serve"], initial: "All customers" },
  ],
  "payment-failed": [
    { key: "source", label: "Payment provider", control: "select", options: ["Stripe", "Adyen", "Braintree"], required: true, initial: "Stripe" },
    { key: "minAmount", label: "Minimum amount (USD)", control: "number", hint: "Leave empty for every amount." },
  ],
  schedule: [
    { key: "cadence", label: "Repeats", control: "select", options: ["Daily", "Weekly", "Monthly"], required: true, initial: "Daily" },
    { key: "time", label: "Time (UTC)", control: "input", required: true, initial: "09:00" },
  ],
  dunning: AGENT_FIELDS,
  collections: AGENT_FIELDS,
  refunds: AGENT_FIELDS,
  "send-email": [
    { key: "to", label: "Send to", control: "select", options: ["Billing contact", "Account owner", "Customer success"], required: true, initial: "Billing contact" },
    { key: "template", label: "Template", control: "select", options: ["Payment receipt", "Payment failed", "Final notice"], required: true },
  ],
  "create-task": [
    { key: "title", label: "Task", control: "input", required: true },
    { key: "assignee", label: "Assign to", control: "select", options: PEOPLE, required: true },
  ],
  "update-customer": [
    { key: "field", label: "Field", control: "select", options: ["Status", "Tag", "Owner"], required: true, initial: "Status" },
    { key: "value", label: "New value", control: "input", required: true },
  ],
  condition: [
    { key: "field", label: "When", control: "select", options: ["Invoice status", "Amount due", "Retries"], required: true, initial: "Invoice status" },
    { key: "operator", label: "Is", control: "select", options: ["is", "is not", "is more than", "is less than"], required: true, initial: "is" },
    { key: "value", label: "Value", control: "input", required: true },
  ],
  wait: [
    { key: "days", label: "Days", control: "number", required: true, initial: "3" },
    { key: "businessDays", label: "Count business days only", control: "switch", initial: false },
  ],
  approval: [
    { key: "approver", label: "Approver", control: "select", options: PEOPLE, required: true },
    { key: "note", label: "What to check", control: "textarea" },
  ],
};

const PERMISSION_DEFAULT: WorkflowPermission = "risk";


function text(config: WorkflowStep["config"], key: string): string {
  const value = config?.[key];
  return typeof value === "string" ? value.trim() : "";
}

function missing(step: WorkflowStep): string[] {
  return FIELDS[step.kind].filter((field) => field.required && field.control !== "switch" && !text(step.config, field.key)).map((field) => field.label);
}

/** The one line under a step's name, written from its config when no summary is given. */
function summarize(step: WorkflowStep): string {
  if (step.summary) return step.summary;
  const c = step.config;
  switch (step.kind) {
    case "invoice-overdue":
      return `When an invoice is ${text(c, "days") || "some"} days overdue${text(c, "segment") && text(c, "segment") !== "All customers" ? ` (${text(c, "segment")})` : ""}`;
    case "payment-failed":
      return `When a ${text(c, "source") || "card"} payment fails${text(c, "minAmount") ? ` over $${text(c, "minAmount")}` : ""}`;
    case "schedule":
      return `${text(c, "cadence") || "Daily"} at ${text(c, "time") || "09:00"} UTC`;
    case "dunning":
    case "collections":
    case "refunds": {
      const instructions = text(c, "instructions");
      return instructions ? instructions.split(/(?<=\.)\s/)[0] : "No instructions yet";
    }
    case "send-email":
      return text(c, "template") ? `${text(c, "template")} to the ${(text(c, "to") || "billing contact").toLowerCase()}` : "No email template yet";
    case "create-task":
      return text(c, "title") ? `${text(c, "title")}${text(c, "assignee") ? ` for ${text(c, "assignee")}` : ""}` : "No task yet";
    case "update-customer":
      return text(c, "value") ? `Set ${(text(c, "field") || "status").toLowerCase()} to ${text(c, "value")}` : "No value yet";
    case "condition":
      return text(c, "value") ? `${text(c, "field")} ${text(c, "operator") || "is"} ${text(c, "value")}` : "No rule yet";
    case "wait": {
      const days = text(c, "days") || "0";
      return `${days} ${c?.businessDays === true ? "business " : ""}day${days === "1" ? "" : "s"}`;
    }
    case "approval":
      return text(c, "approver") ? `${text(c, "approver")} approves before it goes on` : "Pick who approves";
  }
}

/* ----- Tree helpers: every edit returns new arrays, so onChange gets a fresh workflow. ----- */

function walk(steps: WorkflowStep[], visit: (step: WorkflowStep) => void) {
  for (const step of steps) {
    visit(step);
    for (const branch of step.branches ?? []) walk(branch.steps, visit);
  }
}

function findStep(steps: WorkflowStep[], id: string | null | undefined): WorkflowStep | null {
  if (!id) return null;
  let found: WorkflowStep | null = null;
  walk(steps, (step) => {
    if (step.id === id) found = step;
  });
  return found;
}

/** The list a step sits in (the main path or a branch) and its index there. */
function locate(steps: WorkflowStep[], id: string): { list: WorkflowStep[]; index: number; main: boolean } | null {
  const index = steps.findIndex((step) => step.id === id);
  if (index >= 0) return { list: steps, index, main: true };
  for (const step of steps) {
    for (const branch of step.branches ?? []) {
      const inner = locate(branch.steps, id);
      if (inner) return { ...inner, main: false };
    }
  }
  return null;
}

/** Apply fn to the list holding `id` (or to the branch `branchId`) and return the new tree. */
function editList(
  steps: WorkflowStep[],
  match: (list: WorkflowStep[], branchId?: string) => boolean,
  fn: (list: WorkflowStep[]) => WorkflowStep[],
  branchId?: string,
): WorkflowStep[] {
  if (match(steps, branchId)) return fn(steps);
  return steps.map((step) =>
    step.branches
      ? { ...step, branches: step.branches.map((branch) => ({ ...branch, steps: editList(branch.steps, match, fn, branch.id) })) }
      : step,
  );
}

function updateStep(steps: WorkflowStep[], id: string, patch: (step: WorkflowStep) => WorkflowStep): WorkflowStep[] {
  return steps.map((step) => {
    if (step.id === id) return patch(step);
    if (!step.branches) return step;
    return { ...step, branches: step.branches.map((branch) => ({ ...branch, steps: updateStep(branch.steps, id, patch) })) };
  });
}

function count(steps: WorkflowStep[]): number {
  let n = 0;
  walk(steps, () => {
    n += 1;
  });
  return n;
}

let created = 0;
function newId(prefix: string) {
  created += 1;
  return `${prefix}_${created.toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

/** A new step of a kind, with each field's starting value; required fields left empty make it Needs setup. */
function makeStep(kind: WorkflowStepKind): WorkflowStep {
  const entry = LIBRARY[kind];
  const config: Record<string, string | boolean> = {};
  for (const field of FIELDS[kind]) if (field.initial !== undefined) config[field.key] = field.initial;
  const step: WorkflowStep = { id: newId("step"), type: entry.type, kind, name: entry.name, status: "configured", config };
  if (entry.type === "agent") step.permission = PERMISSION_DEFAULT;
  if (kind === "condition") {
    step.name = "Condition";
    step.branches = [
      { id: newId("branch"), label: "Matches", outcome: "yes", steps: [] },
      { id: newId("branch"), label: "Doesn't match", outcome: "no", steps: [] },
    ];
  }
  const gaps = missing(step);
  return gaps.length ? { ...step, status: "needs-setup", error: `Fill in ${gaps.join(", ").toLowerCase()}.` } : step;
}

/** A copy with new ids all the way down. */
function cloneStep(step: WorkflowStep): WorkflowStep {
  return {
    ...step,
    id: newId("step"),
    name: `${step.name} (copy)`,
    branches: step.branches?.map((branch) => ({ ...branch, id: newId("branch"), steps: branch.steps.map((inner) => ({ ...cloneStep(inner), name: inner.name })) })),
  };
}

/* Exact times in UTC, so the server and the browser print the same words. */
const exactFormat = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: "UTC" });

function exact(at: string): string {
  const date = new Date(at);
  return Number.isNaN(date.getTime()) ? at : `${exactFormat.format(date)} UTC`;
}

function plural(n: number, word: string) {
  return `${n} ${word}${n === 1 ? "" : "s"}`;
}

function StatusBadge({ status }: { status: WorkflowStepStatus }) {
  const look = STEP_STATUS[status];
  return (
    <Badge tone={look.tone} icon={look.icon} size="sm">
      {look.label}
    </Badge>
  );
}

/** The live note: a kit Toast (role=status). key makes the same words announce again. */
interface Note {
  key: number;
  title: string;
  status: "success" | "warning";
}

/** Where a new step goes: after a step, or first in an empty branch. */
type Slot = { after: string } | { branch: string };

/**
 * Screen: one workflow's builder on one page. The shared Northwind app nav (Workflows under Agents),
 * a PageHeader with the breadcrumb, status, last saved, Test run, Publish and a menu, then the step
 * library, the flow as an ordered list of kit Cards with insert points and Condition paths side by
 * side, and the inspector (or the test run) in the rail. Below --grid-breakpoint-lg the library opens
 * in a Drawer; below --grid-breakpoint-md the nav and the inspector do too. Renders its own `<main>`;
 * loading, empty, needs setup, test run and read-only are built in.
 */
export function WorkflowBuilderScreen({
  workflow: workflowProp = SAMPLE_WORKFLOW,
  selectedStepId: selectedProp,
  onSelectStep,
  onChange,
  onPublish,
  onTestRun,
  onAction,
  onNavigate,
  validation,
  testRun,
  workspace = SAMPLE_WORKFLOW_WORKSPACE,
  user = SAMPLE_WORKFLOW_USER,
  loading = false,
  readOnly = false,
  className,
  ref,
}: WorkflowBuilderScreenProps) {
  const narrow = useBelow("--grid-breakpoint-md", "64rem");
  /* Below --grid-breakpoint-lg the rail shows only with a step, the test run or the guide open. */
  const compact = useBelow("--grid-breakpoint-lg", "80rem");
  /* Below --grid-breakpoint-sm (phones) controls are 40px. */
  const phone = useBelow("--grid-breakpoint-sm", "40rem");
  const controlSize: "sm" | "lg" = phone ? "lg" : "sm";
  const uid = useId();
  const [navOpen, setNavOpen] = useState(false);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [local, setLocal] = useState<Workflow | null>(null);
  const [localSelected, setLocalSelected] = useState<string | null>(null);
  /* What the rail shows: the open step (or, with none, the guide or Empty), the test run, or the guide opened below lg. */
  const [panel, setPanel] = useState<"inspector" | "test" | "guide">(testRun ? "test" : "inspector");
  const [pendingDelete, setPendingDelete] = useState<WorkflowStep | null>(null);
  const [deleteWorkflow, setDeleteWorkflow] = useState(false);
  const [note, setNote] = useState<Note | null>(null);
  const [spoken, setSpoken] = useState("");
  /* Focus to move after the next render: a step's Configure, the inspector heading, or the flow heading. */
  const focusNext = useRef<string | null>(null);

  /* The screen keeps its own edits until the workflow prop changes. */
  const [seen, setSeen] = useState(workflowProp);
  if (seen !== workflowProp) {
    setSeen(workflowProp);
    setLocal(null);
  }
  const workflow = local ?? workflowProp;
  const steps = workflow.steps;
  const selectedId = selectedProp !== undefined ? selectedProp : localSelected;
  const selected = findStep(steps, selectedId);
  const hasTrigger = steps[0]?.type === "trigger";

  /* A test run passed in opens its panel. */
  const [seenRun, setSeenRun] = useState(testRun);
  if (seenRun !== testRun) {
    setSeenRun(testRun);
    if (testRun) setPanel("test");
  }

  const issues: WorkflowValidationIssue[] =
    validation ??
    (() => {
      const list: WorkflowValidationIssue[] = [];
      walk(steps, (step) => {
        if (step.status !== "configured") list.push({ stepId: step.id, message: `${step.name}: ${step.error ?? STEP_STATUS[step.status].label}` });
      });
      return list;
    })();

  const ids = {
    flowHeading: `${uid}-flow`,
    inspectorHeading: `${uid}-inspector`,
    guideHeading: `${uid}-guide`,
    configure: (id: string) => `${uid}-configure-${id}`,
  };

  useEffect(() => {
    const target = focusNext.current;
    if (!target) return;
    focusNext.current = null;
    const frame = requestAnimationFrame(() => document.getElementById(target)?.focus());
    return () => cancelAnimationFrame(frame);
  });

  function say(title: string, status: Note["status"] = "success") {
    setNote((current) => ({ key: (current?.key ?? 0) + 1, title, status }));
  }

  /** Words for screen readers only, like a move; cleared first so the same words announce again. */
  function speak(words: string) {
    setSpoken("");
    requestAnimationFrame(() => setSpoken(words));
  }

  function go(destination: WorkflowBuilderDestination, detail?: WorkflowBuilderNavigateDetail) {
    setNavOpen(false);
    onNavigate?.(destination, detail);
  }

  function commit(nextSteps: WorkflowStep[]) {
    const next = { ...workflow, steps: nextSteps };
    setLocal(next);
    onChange?.(next);
  }

  function select(id: string | null, focus = true) {
    const previous = selectedId;
    setLocalSelected(id);
    onSelectStep?.(id);
    if (id) {
      setPanel("inspector");
      if (focus && !narrow) focusNext.current = ids.inspectorHeading;
    } else if (previous && focus) {
      focusNext.current = ids.configure(previous);
    }
  }

  /* ----- Edits ----- */

  function insert(kind: WorkflowStepKind, slot?: Slot) {
    if (readOnly) return;
    const step = makeStep(kind);
    if (LIBRARY[kind].type === "trigger") {
      if (hasTrigger) {
        commit(steps.map((item, index) => (index === 0 ? { ...step, id: item.id } : item)));
        say(`Trigger changed to ${step.name}`);
        return;
      }
      commit([step, ...steps]);
      say(`${step.name} added as the trigger`);
      select(step.id);
      return;
    }
    const target: Slot =
      slot ?? (selected ? { after: selected.id } : steps.length ? { after: steps[steps.length - 1].id } : { after: "" });
    let nextSteps: WorkflowStep[];
    let where: string;
    if ("branch" in target) {
      nextSteps = editList(steps, (_list, branchId) => branchId === target.branch, () => [step]);
      const branch = (() => {
        let found: WorkflowBranch | undefined;
        walk(steps, (item) => {
          found = found ?? item.branches?.find((b) => b.id === target.branch);
        });
        return found;
      })();
      where = branch ? `to the ${OUTCOME[branch.outcome].label} path` : "";
    } else if (!target.after) {
      nextSteps = [...steps, step];
      where = "";
    } else {
      nextSteps = editList(
        steps,
        (list) => list.some((item) => item.id === target.after),
        (list) => {
          const index = list.findIndex((item) => item.id === target.after);
          return [...list.slice(0, index + 1), step, ...list.slice(index + 1)];
        },
      );
      where = `after ${findStep(steps, target.after)?.name ?? "the step"}`;
    }
    commit(nextSteps);
    setLibraryOpen(false);
    say(`${step.name} added${where ? ` ${where}` : ""}`);
    select(step.id);
  }

  function move(step: WorkflowStep, delta: -1 | 1) {
    const place = locate(steps, step.id);
    if (!place) return;
    const to = place.index + delta;
    /* The trigger stays first on the main path. */
    const floor = place.main && hasTrigger ? 1 : 0;
    if (to < floor || to >= place.list.length || (place.main && step.type === "trigger")) return;
    commit(
      editList(
        steps,
        (list) => list.some((item) => item.id === step.id),
        (list) => {
          const next = [...list];
          [next[place.index], next[to]] = [next[to], next[place.index]];
          return next;
        },
      ),
    );
    focusNext.current = ids.configure(step.id);
    speak(`${step.name} moved ${delta < 0 ? "up" : "down"}, now step ${to + 1} of ${place.list.length}${place.main ? "" : " in its path"}.`);
  }

  function duplicate(step: WorkflowStep) {
    const copy = cloneStep(step);
    commit(
      editList(
        steps,
        (list) => list.some((item) => item.id === step.id),
        (list) => {
          const index = list.findIndex((item) => item.id === step.id);
          return [...list.slice(0, index + 1), copy, ...list.slice(index + 1)];
        },
      ),
    );
    say(`${step.name} duplicated`);
    select(copy.id);
  }

  function remove(step: WorkflowStep) {
    const place = locate(steps, step.id);
    commit(editList(steps, (list) => list.some((item) => item.id === step.id), (list) => list.filter((item) => item.id !== step.id)));
    if (selectedId === step.id) {
      setLocalSelected(null);
      onSelectStep?.(null);
    }
    const before = place && place.index > 0 ? place.list[place.index - 1] : place?.list[place.index + 1];
    focusNext.current = before ? ids.configure(before.id) : ids.flowHeading;
    say(`${step.name} deleted`);
    onAction?.("delete-step", step.id);
  }

  function edit(step: WorkflowStep, patch: Partial<WorkflowStep>, config?: Record<string, string | boolean>) {
    commit(
      updateStep(steps, step.id, (current) => {
        const next: WorkflowStep = { ...current, ...patch, ...(config ? { config: { ...current.config, ...config }, summary: undefined } : {}) };
        if (!config || next.status === "error") return next;
        const gaps = missing(next);
        return gaps.length
          ? { ...next, status: "needs-setup", error: `Fill in ${gaps.join(", ").toLowerCase()}.` }
          : { ...next, status: "configured", error: undefined };
      }),
    );
  }

  function publish() {
    if (issues.length) {
      const first = issues[0];
      select(first.stepId);
      say(`Set up ${plural(issues.length, "step")} before you publish`, "warning");
      return;
    }
    onPublish?.();
  }

  function startTest() {
    setPanel("test");
    onTestRun?.();
  }

  /* ----- Header ----- */

  const status = WORKFLOW_STATUS[workflow.status];
  const subtitle = (
    <>
      <Badge tone={status.tone} icon={status.icon} size="sm">
        {status.label}
      </Badge>{" "}
      <time dateTime={workflow.savedAt} title={exact(workflow.savedAt)}>
        Last saved {workflow.savedLabel ?? exact(workflow.savedAt)}
      </time>
    </>
  );

  const menuGroups: DropdownMenuGroup[] = [
    { items: [
      { id: "duplicate", label: "Duplicate", icon: Copy },
      { id: "version-history", label: "Version history", icon: History },
    ] },
    { items: [{ id: "delete", label: "Delete workflow", icon: Trash2, danger: true }] },
  ];

  const empty = !loading && steps.length === 0;

  const headerActions = (
    <>
      {narrow ? (
        <IconButton icon={Menu} ariaLabel="Menu" appearance="ghost" mode="neutral" aria-expanded={navOpen} onClick={() => setNavOpen(true)} />
      ) : null}
      <Button appearance="outline" mode="neutral" size="sm" iconStart={Play} onClick={startTest} disabled={loading || empty}>
        Test run
      </Button>
      {readOnly ? null : (
        <Button appearance="solid" mode="primary" size="sm" iconStart={Upload} onClick={publish} disabled={loading || empty}>
          Publish
        </Button>
      )}
      <DropdownMenu
        ariaLabel={`More actions for ${workflow.name}`}
        iconStart={Ellipsis}
        appearance="ghost"
        mode="neutral"
        size="sm"
        align="end"
        disabled={loading}
        groups={menuGroups}
        onSelect={(id) => {
          if (id === "delete") setDeleteWorkflow(true);
          else onAction?.(id as "duplicate" | "version-history", workflow.id);
        }}
      />
    </>
  );

  /* ----- Library ----- */

  const needle = query.trim().toLowerCase();
  const libraryItems: ListViewItem[] = KINDS.filter((kind) => {
    const entry = LIBRARY[kind];
    return !needle || `${entry.name} ${entry.description} ${TYPE_WORD[entry.type]}`.toLowerCase().includes(needle);
  }).map((kind) => ({
    id: kind,
    primary: LIBRARY[kind].name,
    secondary: hasTrigger && steps[0].kind === kind ? "Current trigger" : LIBRARY[kind].description,
    icon: LIBRARY[kind].icon,
    group: LIBRARY[kind].type,
  }));


  const library = (
    <div className={styles.library}>
      <div className={styles.librarySearch} role="search" aria-label="Steps">
        <Input
          id={`${uid}-library`}
          type="search"
          size="sm"
          iconStart={Search}
          ariaLabel="Search steps"
          placeholder="Search steps"
          value={query}
          onChange={setQuery}
          disabled={loading}
        />
      </div>
      {loading ? (
        <Skeleton layout="list" lines={8} label="Loading steps" />
      ) : (
        <ListView
          label={selected ? `Step library: adds after ${selected.name}` : "Step library: adds at the end"}
          size="sm"
          groups={GROUPS}
          items={libraryItems}
          interaction="drill"
          onOpen={(id) => insert(id as WorkflowStepKind)}
          empty={{ title: "No steps match", description: "Try another word, like email or wait." }}
        />
      )}
    </div>
  );

  /* ----- Flow ----- */

  const insertGroups: DropdownMenuGroup[] = GROUPS.filter((group) => group.id !== "trigger").map((group) => ({
    heading: group.label,
    items: KINDS.filter((kind) => LIBRARY[kind].type === group.id).map((kind) => ({ id: kind, label: LIBRARY[kind].name, icon: LIBRARY[kind].icon })),
  }));

  /* The path a test run took so far: its connectors take the brand colour. */
  const taken = new Set((testRun?.steps ?? []).filter((item) => item.status !== "pending").map((item) => item.stepId));

  /* edges: what the connector meets above (start) and below (end). "card": a port on the card's border and
     a line to it. "line": a line to the edge, where it joins another connector (a path's label row, or the
     split's merge). "none": that half of the line is left out. */
  function insertPoint(slot: Slot, label: string, active = false, edges: { start: LinkEdge; end: LinkEdge } = { start: "card", end: "card" }) {
    const className = cx(
      styles.link,
      active && styles.linkActive,
      readOnly && styles.linkPlain,
      edges.start === "line" && styles.linkLineStart,
      edges.end === "line" && styles.linkLineEnd,
      edges.start === "none" && styles.linkOpenStart,
      edges.end === "none" && styles.linkOpenEnd,
    );
    const ports = (
      <>
        {edges.start === "card" ? <span className={cx(styles.port, styles.portStart)} aria-hidden="true" /> : null}
        {edges.end === "card" ? <span className={cx(styles.port, styles.portEnd)} aria-hidden="true" /> : null}
      </>
    );
    if (readOnly) return <div className={className} aria-hidden="true">{ports}</div>;
    return (
      <div className={className}>
        {ports}
        <span className={styles.insert}>
          <DropdownMenu
            ariaLabel={label}
            iconStart={Plus}
            appearance="outline"
            mode="neutral"
            size={controlSize}
            searchable
            searchPlaceholder="Search steps"
            groups={insertGroups}
            onSelect={(kind) => insert(kind as WorkflowStepKind, slot)}
          />
        </span>
      </div>
    );
  }

  function stepKeys(event: ReactKeyboardEvent<HTMLLIElement>, step: WorkflowStep) {
    if (readOnly || !event.altKey || (event.key !== "ArrowUp" && event.key !== "ArrowDown")) return;
    /* Only this step's own row, not a step inside its paths. */
    const own = (event.target as Element).closest("li");
    if (own !== event.currentTarget) return;
    event.preventDefault();
    move(step, event.key === "ArrowUp" ? -1 : 1);
  }

  /** One step: a compact row with its number, icon, name, summary, type, Configure and its menu. */
  function stepRow(step: WorkflowStep, index: number, list: WorkflowStep[], path: { label: string } | null) {
    const entry = LIBRARY[step.kind];
    const Icon = entry.icon;
    const isSelected = step.id === selectedId;
    const floor = !path && hasTrigger ? 1 : 0;
    const canUp = !(step.type === "trigger" && !path) && index - 1 >= floor;
    const canDown = !(step.type === "trigger" && !path) && index + 1 < list.length;
    const word = typeWord(step);
    const eyebrow = path ? `${path.label} path, step ${index + 1} · ${word}` : `Step ${index + 1} · ${word}`;
    const Heading = path ? "h4" : "h3";
    return (
      <div className={styles.rowBox}>
        <div className={cx(styles.row, isSelected && styles.selected)}>
          <span className={styles.number} aria-hidden="true">
            {index + 1}
          </span>
          <span className={styles.tile} aria-hidden="true">
            <Icon size={16} aria-hidden="true" />
          </span>
          <div className={styles.copy}>
            <div className={styles.line}>
              <Heading className={styles.stepName}>
                <span className={styles.srOnly}>{eyebrow}: </span>
                {step.name}
              </Heading>
              <p className={styles.summary}>{summarize(step)}</p>
            </div>
            {step.status === "configured" ? (
              <span className={styles.srOnly}>{STEP_STATUS.configured.label}</span>
            ) : (
              <span className={styles.status}>
                <StatusBadge status={step.status} />
              </span>
            )}
            {step.status === "error" && step.error ? <p className={styles.issue}>{step.error}</p> : null}
          </div>
          <span className={styles.type} aria-hidden="true">
            {word}
          </span>
          <span className={styles.rowActions}>
            <IconButton
              id={ids.configure(step.id)}
              icon={readOnly ? Eye : SlidersHorizontal}
              ariaLabel={`${readOnly ? "View" : "Configure"} ${step.name}`}
              appearance={isSelected ? "soft" : "ghost"}
              mode={isSelected ? "primary" : "neutral"}
              size={controlSize}
              aria-pressed={isSelected}
              aria-keyshortcuts={readOnly ? undefined : "Alt+ArrowUp Alt+ArrowDown"}
              onClick={() => select(isSelected ? null : step.id)}
            />
            {readOnly ? null : (
              <DropdownMenu
                ariaLabel={`Step actions for ${step.name}`}
                iconStart={Ellipsis}
                appearance="ghost"
                mode="neutral"
                size={controlSize}
                align="end"
                groups={[
                  { items: [
                    { id: "up", label: "Move up", icon: ArrowUp, disabled: !canUp, description: "Alt+Up arrow" },
                    { id: "down", label: "Move down", icon: ArrowDown, disabled: !canDown, description: "Alt+Down arrow" },
                    { id: "duplicate", label: "Duplicate step", icon: Copy, disabled: step.type === "trigger" },
                  ] },
                  { items: [{ id: "delete", label: "Delete step", icon: Trash2, danger: true }] },
                ]}
                onSelect={(id) => {
                  if (id === "up") move(step, -1);
                  if (id === "down") move(step, 1);
                  if (id === "duplicate") duplicate(step);
                  if (id === "delete") setPendingDelete(step);
                }}
              />
            )}
          </span>
        </div>
      </div>
    );
  }

  function renderList(list: WorkflowStep[], path: { label: string; merges: boolean } | null, label: string) {
    return (
      <ol className={styles.flow} role="list" aria-label={label}>
        {list.map((step, index) => {
          const last = index === list.length - 1;
          const next = list[index + 1];
          /* A Condition's paths merge back into the line after it, unless nothing follows (read-only, last step). */
          const merges = !(readOnly && last && !path?.merges);
          return (
            <li key={step.id} className={styles.item} onKeyDown={(event) => stepKeys(event, step)} aria-current={step.id === selectedId ? "step" : undefined}>
              {stepRow(step, index, list, path)}
              {step.branches?.length ? (
                <>
                  {/* Org-chart connector: a port on the Condition row and a 12px stem to one bar across the paths. Each path drops
                      from the bar to its label, then 12px to its first row, and rises back to a bar that meets the line into the next
                      step. Stacked (narrow), one straight line down instead. Decorative: the lists carry the structure. */}
                  <div className={cx(styles.split, taken.has(step.id) && styles.splitActive)} aria-hidden="true">
                    <span className={cx(styles.port, styles.portStart)} />
                    <span className={styles.stem} />
                    <span className={cx(styles.port, styles.junction)} />
                  </div>
                  <div className={cx(styles.branches, taken.has(step.id) && styles.splitActive, merges && styles.branchesMerge)}>
                    {step.branches.map((branch, branchIndex) => {
                      const look = OUTCOME[branch.outcome];
                      const headingId = `${uid}-branch-${branch.id}`;
                      const pathLabel = `${look.label} path: ${branch.label}`;
                      const empty = !branch.steps.length;
                      return (
                        <section
                          key={branch.id}
                          className={cx(styles.branch, branchIndex === 0 ? styles.branchStart : styles.branchEnd)}
                          aria-labelledby={headingId}
                        >
                          <span className={styles.drop} aria-hidden="true" />
                          <h4 id={headingId} className={styles.branchHead}>
                            <Badge tone={look.tone} icon={look.icon} size="sm">
                              {look.label}
                            </Badge>
                            <span className={styles.branchName}>{branch.label}</span>
                          </h4>
                          {empty ? (
                            <div className={styles.emptyPath}>
                              {readOnly ? null : insertPoint({ branch: branch.id }, `Add step to the ${look.label} path`, false, { start: "line", end: "line" })}
                              <p className={styles.emptyNote}>No steps yet</p>
                            </div>
                          ) : (
                            <>
                              <span className={styles.headDrop} aria-hidden="true">
                                <span className={cx(styles.port, styles.portEnd)} />
                              </span>
                              {renderList(branch.steps, { label: look.label, merges }, `${pathLabel}, ${plural(branch.steps.length, "step")}`)}
                            </>
                          )}
                          {merges ? (
                            <>
                              <span className={styles.tail} aria-hidden="true" />
                              <span className={styles.rise} aria-hidden="true" />
                            </>
                          ) : null}
                        </section>
                      );
                    })}
                    {merges ? <span className={cx(styles.port, styles.mergePort)} aria-hidden="true" /> : null}
                  </div>
                  {/* Stacked, the merge is not drawn, so say it in words when steps follow. */}
                  {next ? <p className={styles.rejoin}>Both paths join again here</p> : null}
                </>
              ) : null}
              {readOnly && last && !path?.merges ? null : (
                insertPoint(
                  { after: step.id },
                  `Add step after ${step.name}${step.branches?.length ? ", after both paths" : ""}`,
                  /* After a Condition, the merge line is part of whichever path the run took, so it shares that path's colour. */
                  step.branches?.length
                    ? taken.has(step.id) && step.branches.some((branch) => Boolean(branch.steps[0] && taken.has(branch.steps[0].id)))
                    : Boolean(next && taken.has(step.id) && taken.has(next.id)),
                  { start: step.branches?.length ? "line" : "card", end: last ? (path?.merges ? "line" : "none") : "card" },
                )
              )}
            </li>
          );
        })}
      </ol>
    );
  }

  /** A guide task's Set up: open that step, then focus its Configure in the flow and scroll it into view. */
  function jumpTo(stepId: string) {
    select(stepId, false);
    if (!narrow) focusNext.current = ids.configure(stepId);
    document.getElementById(ids.configure(stepId))?.scrollIntoView({ block: "center" });
  }

  /* ----- Needs setup: a kit SetupGuide in the rail ----- */

  const blocking = new Map(issues.map((item) => [item.stepId, item.message]));
  const setupTasks: SetupTask[] = [];
  walk(steps, (step) => {
    const open = blocking.has(step.id);
    setupTasks.push({
      id: step.id,
      label: step.name,
      description: open ? (step.error ?? blocking.get(step.id)) : summarize(step),
      status: open ? "todo" : "done",
      actionLabel: open ? "Set up" : undefined,
    });
  });
  const needsSetup = !readOnly && !loading && issues.length > 0;
  const issueWords = `${NUMBER_WORDS[issues.length] ?? issues.length} ${issues.length === 1 ? "step needs" : "steps need"}`;

  function guide(dismissable: boolean) {
    return (
      <SetupGuide
        title="Before it goes live"
        description={`${issueWords} setup before you publish. Then run a test.`}
        tasks={setupTasks}
        onTaskAction={jumpTo}
        onDismiss={dismissable ? () => setPanel("inspector") : undefined}
      />
    );
  }

  const stepCount = count(steps);
  let pathCount = 0;
  walk(steps, (step) => {
    pathCount += step.branches?.length ?? 0;
  });
  const counts = loading
    ? "Loading"
    : phone || (compact && needsSetup)
      ? plural(stepCount, "step")
      : `${plural(stepCount, "step")} · ${plural(pathCount, "path")}`;

  let flow;
  if (loading) {
    flow = (
      <div className={styles.flowLoading}>
        <Skeleton layout="card" label="Loading the flow" />
        <Skeleton layout="card" />
        <Skeleton layout="card" />
      </div>
    );
  } else if (empty) {
    flow = (
      <Empty
        kind="first-use"
        size="lg"
        icon={WorkflowIcon}
        title="Pick a trigger"
        description={`A workflow starts when something happens. Pick what starts ${workflow.name}.`}
        actions={
          readOnly ? undefined : (
            <div className={styles.triggers}>
              {KINDS.filter((kind) => LIBRARY[kind].type === "trigger").map((kind) => (
                <Button key={kind} appearance="outline" mode="neutral" size="sm" iconStart={LIBRARY[kind].icon} onClick={() => insert(kind)}>
                  {LIBRARY[kind].name}
                </Button>
              ))}
            </div>
          )
        }
      />
    );
  } else {
    flow = renderList(steps, null, `${workflow.name}: ${plural(count(steps), "step")}, top to bottom`);
  }

  /* ----- Inspector ----- */

  function control(step: WorkflowStep, field: FieldDef) {
    const id = `${uid}-field-${step.id}-${field.key}`;
    const value = step.config?.[field.key];
    if (field.control === "switch") {
      /* The labelled Switch (label at the start, switch at the end) with its hint as a caption under it. */
      return (
        <div key={field.key} className={styles.switchRow}>
          <Switch
            id={id}
            size="sm"
            label={field.label}
            checked={value === true}
            disabled={readOnly}
            describedBy={field.hint ? `${id}-hint` : undefined}
            onChange={(checked) => edit(step, {}, { [field.key]: checked })}
          />
          {field.hint ? (
            <p id={`${id}-hint`} className={styles.caption}>
              {field.hint}
            </p>
          ) : null}
        </div>
      );
    }
    const empty = field.required && !text(step.config, field.key);
    const error = empty && step.status === "needs-setup" ? `Fill in ${field.label.toLowerCase()}.` : undefined;
    let input;
    if (field.control === "select") {
      input = (
        <Select
          id={id}
          size="sm"
          placeholder={`Pick ${field.label.toLowerCase()}`}
          options={(field.options ?? []).map((option) => ({ value: option, label: option }))}
          value={typeof value === "string" && value ? value : undefined}
          disabled={readOnly}
          error={Boolean(error)}
          onChange={(next) => edit(step, {}, { [field.key]: next as string })}
        />
      );
    } else if (field.control === "textarea") {
      input = (
        <Textarea
          id={id}
          size="sm"
          rows={3}
          value={typeof value === "string" ? value : ""}
          disabled={readOnly}
          error={Boolean(error)}
          onChange={(next) => edit(step, {}, { [field.key]: next })}
        />
      );
    } else if (field.control === "number") {
      const parsed = typeof value === "string" && value.trim() !== "" ? Number(value) : null;
      input = (
        <NumberInput
          id={id}
          size="sm"
          min={0}
          value={parsed !== null && Number.isFinite(parsed) ? parsed : null}
          disabled={readOnly}
          error={Boolean(error)}
          onChange={(next) => edit(step, {}, { [field.key]: next === null ? "" : String(next) })}
        />
      );
    } else {
      input = (
        <Input
          id={id}
          size="sm"
          type="text"
          value={typeof value === "string" ? value : ""}
          disabled={readOnly}
          error={Boolean(error)}
          onChange={(next: string) => edit(step, {}, { [field.key]: next })}
        />
      );
    }
    return (
      <Field key={field.key} label={field.label} htmlFor={id} hint={field.hint} required={field.required} error={error}>
        {input}
      </Field>
    );
  }

  function inspector(step: WorkflowStep) {
    const agent = step.type === "agent";
    return (
      <div className={styles.inspector}>
        {step.status === "error" && step.error ? (
          <Alert variant="danger" title="This step can't run">
            {step.error}
          </Alert>
        ) : null}
        <Field label="Name" htmlFor={`${uid}-name-${step.id}`}>
          <Input
            id={`${uid}-name-${step.id}`}
            size="sm"
            value={step.name}
            disabled={readOnly}
            onChange={(next: string) => edit(step, { name: next })}
          />
        </Field>
        {FIELDS[step.kind].map((field) => control(step, field))}
        {agent ? (
          <div className={styles.autonomy}>
            <AutonomyDial
              size="sm"
              surface="flush"
              value={step.permission ?? PERMISSION_DEFAULT}
              onValueChange={(next) => edit(step, { permission: next as WorkflowPermission })}
              disabled={readOnly}
              disabledReason={readOnly ? "Live workflows are read-only." : undefined}
            />
          </div>
        ) : null}
        {agent || !readOnly ? (
          <div className={cx(styles.inspectorFoot, !agent && styles.inspectorFootEnd)}>
            {agent ? (
              <span className={styles.inlineLink}>
                <Button
                  appearance="ghost"
                  mode="primary"
                  size={controlSize}
                  iconEnd={ArrowUpRight}
                  onClick={() => go("agent-permissions", { agentId: step.kind })}
                >
                  Agent permissions
                </Button>
              </span>
            ) : null}
            {readOnly ? null : (
              <Button appearance="outline" mode="danger" size={controlSize} iconStart={Trash2} onClick={() => setPendingDelete(step)}>
                Delete step
              </Button>
            )}
          </div>
        ) : null}
      </div>
    );
  }

  /* ----- Test run ----- */

  const runSteps: AgentTrailStep[] = testRun
    ? testRun.steps.map((item) => ({
        id: item.stepId,
        label: findStep(steps, item.stepId)?.name ?? item.stepId,
        status: item.status,
        duration: item.duration,
        sublabel: item.detail,
      }))
    : steps.filter((step) => !step.branches).map((step) => ({ id: step.id, label: step.name, status: "pending" as const }));

  const runAlert = (() => {
    if (!testRun) return { variant: "info" as const, title: "Starting the test run", body: "Results show here step by step. Test runs send no emails and move no money." };
    const waiting = testRun.steps.find((item) => item.status === "approval");
    const failed = testRun.steps.find((item) => item.status === "failed");
    if (testRun.status === "failed") return { variant: "danger" as const, title: "Test run failed", body: failed ? `It stopped at ${findStep(steps, failed.stepId)?.name ?? "a step"}.` : "A step failed." };
    if (testRun.status === "passed") return { variant: "success" as const, title: "Test run passed", body: "Every step on the path ran." };
    if (testRun.status === "waiting") return { variant: "warning" as const, title: "Waiting for an approval", body: waiting?.detail ?? "A person needs to approve before it goes on." };
    return { variant: "info" as const, title: "Test run in progress", body: "Results show here step by step." };
  })();

  /** A step in the test run: mark it in the flow without leaving the test run. */
  function pickRunStep(id: string | null) {
    if (!id) return;
    setLocalSelected(id);
    onSelectStep?.(id);
    focusNext.current = ids.configure(id);
  }

  function testPanel() {
    return (
      <div className={styles.inspector}>
        <Alert variant={runAlert.variant} title={runAlert.title}>
          {runAlert.body}
        </Alert>
        <AgentTrail
          title={`${workflow.name}, test`}
          icon={Play}
          variant="list"
          steps={runSteps}
          progress={testRun ? { current: testRun.steps.filter((item) => item.status === "done").length, total: testRun.steps.length } : undefined}
          selectedStepId={selectedId}
          onSelectStep={pickRunStep}
        />
        {testRun?.runId ? (
          <span className={styles.inlineLink}>
            <Button appearance="ghost" mode="neutral" size="sm" iconEnd={ArrowUpRight} onClick={() => go("run", { runId: testRun.runId })}>
              Open in Run / Handoffs
            </Button>
          </span>
        ) : null}
      </div>
    );
  }

  /* ----- Rail ----- */

  const railTest = panel === "test" && !loading && !empty;
  /* The guide: at lg and up whenever no step is open and steps need setup; below lg when opened from the bar. */
  const railGuide = !railTest && needsSetup && (panel === "guide" || (!selected && !compact));

  const railEmpty = (
    <Empty
      kind="no-data"
      size="sm"
      icon={MousePointerClick}
      title={readOnly ? "Pick a step to see it" : "Pick a step to set it up"}
      description={readOnly ? "View on a step shows its settings here." : "Configure on a step opens its settings here. Add steps with Add step or the + between steps."}
    />
  );

  /* The rail's header bar: the step's icon and name, Test run or Step settings, and Close. */
  const RailIcon = !railTest && selected ? LIBRARY[selected.kind].icon : null;
  const railTitle = railTest ? "Test run" : selected ? selected.name : "Step settings";
  const railCloseLabel = railTest ? "Close test run" : selected ? "Close step settings" : null;

  function closeRail() {
    if (railTest) setPanel("inspector");
    else select(null);
  }

  /* Below --grid-breakpoint-lg the rail shows only with a step, the test run or the guide open, so the flow keeps the room. */
  const showRail = !narrow && (!compact || (!loading && (railTest || selected !== null || railGuide)));

  /* Below --grid-breakpoint-lg the count of steps that need setup opens the guide (the rail, or the Drawer below md). */
  const setupButton =
    compact && needsSetup ? (
      <Button appearance="ghost" mode="neutral" size={controlSize} aria-expanded={panel === "guide"} onClick={() => setPanel("guide")}>
        {`${issues.length} need${issues.length === 1 ? "s" : ""} setup`}
      </Button>
    ) : null;

  const addButton =
    !readOnly && !loading ? (
      <Button appearance="outline" mode="neutral" size={controlSize} iconStart={Plus} aria-expanded={libraryOpen} onClick={() => setLibraryOpen(true)}>
        Add step
      </Button>
    ) : null;

  const readOnlyAlert =
    readOnly && !loading ? (
      <Alert variant="info" title={`${workflow.name} is live`}>
        Live workflows are read-only. Pause it to make changes.
      </Alert>
    ) : null;

  const nav = (inDrawer?: boolean) => (
    <AppNav label="App" workspace={workspace} groups={NAV} active="workflows" onNavigate={(id) => go(id as WorkflowBuilderDestination)} user={user} inDrawer={inDrawer} />
  );

  const deleteChildren = pendingDelete?.branches ? count(pendingDelete.branches.flatMap((branch) => branch.steps)) : 0;

  const drawerPanel = panel === "test" && !empty ? "test" : panel === "guide" && needsSetup ? "guide" : selected ? "inspector" : null;

  return (
    <div ref={ref} {...nisthaAttr("workflow-builder")} className={cx("layout-shell layout-shell--inset layout-shell--viewport", styles.shell, className)}>
      <div className={cx("layout-app", narrow && styles.appNarrow)}>
        {narrow ? null : nav()}
        <main className={cx("layout-canvas", styles.page)} aria-label={`Workflow builder: ${workflow.name}`} aria-busy={loading || undefined}>
          <div className="layout-header">
            <PageHeader
              title={workflow.name}
              subtitle={subtitle}
              breadcrumbs={[{ label: "Workflows", onClick: () => go("workflows") }, { label: workflow.name }]}
              actions={headerActions}
            />
          </div>
          <div className={cx("layout-workspace", !showRail && "layout-workspace--flush", styles.workspace)}>
            <section className={cx("layout-content", styles.flowColumn)} aria-labelledby={ids.flowHeading}>
              {readOnlyAlert}
              <div className={styles.frame}>
                <div className={styles.frameBar}>
                  <span className={styles.frameTitle}>
                    <WorkflowIcon size={16} aria-hidden="true" className={styles.frameIcon} />
                    <h2 id={ids.flowHeading} tabIndex={-1} className={styles.frameName}>
                      {narrow ? (
                        <>
                          Flow<span className={styles.srOnly}>: {workflow.name}</span>
                        </>
                      ) : (
                        <>
                          <span className={styles.srOnly}>Flow: </span>
                          {workflow.name}
                        </>
                      )}
                    </h2>
                    <span className={styles.frameMeta}>{counts}</span>
                    {setupButton ? <span className={styles.frameSlot}>{setupButton}</span> : null}
                  </span>
                  <span className={styles.frameControls}>{addButton}</span>
                </div>
                <div className={styles.canvas}>{flow}</div>
              </div>
            </section>
            {!showRail ? null : railGuide ? (
              <aside className={styles.railGuide} aria-labelledby={ids.guideHeading}>
                {/* The guide's own title is an h3, so the rail keeps an h2 for the page outline. */}
                <h2 id={ids.guideHeading} className={styles.srOnly}>
                  Setup
                </h2>
                {guide(panel === "guide")}
              </aside>
            ) : (
              <aside className={styles.frame} aria-labelledby={ids.inspectorHeading}>
                <div className={styles.frameBar}>
                  <span className={styles.frameTitle}>
                    {RailIcon ? <RailIcon size={16} aria-hidden="true" className={styles.frameIcon} /> : null}
                    <h2 id={ids.inspectorHeading} tabIndex={-1} className={styles.frameName}>
                      {railTitle}
                    </h2>
                  </span>
                  {railCloseLabel ? (
                    <IconButton icon={X} ariaLabel={railCloseLabel} appearance="ghost" mode="neutral" size="sm" onClick={closeRail} />
                  ) : null}
                </div>
                <div className={styles.panelBody}>{railTest ? testPanel() : selected ? inspector(selected) : railEmpty}</div>
              </aside>
            )}
          </div>
        </main>
      </div>
      {narrow ? (
        <Drawer open={navOpen} onClose={() => setNavOpen(false)} side="left" size="sm" title={workspace.name} eyebrow="App">
          {nav(true)}
        </Drawer>
      ) : null}
      {readOnly ? null : (
        <Drawer
          open={libraryOpen}
          onClose={() => setLibraryOpen(false)}
          side="left"
          size="sm"
          title="Step library"
          description={selected ? `Adds after ${selected.name}` : "Adds at the end"}
        >
          {library}
        </Drawer>
      )}
      {narrow ? (
        <Drawer
          open={!loading && drawerPanel !== null}
          onClose={() => (drawerPanel === "inspector" ? select(null) : setPanel("inspector"))}
          side="right"
          size="md"
          fullScreenBelow="sm"
          eyebrow={drawerPanel === "inspector" && selected ? `${typeWord(selected)} · ${LIBRARY[selected.kind].name}` : workflow.name}
          title={drawerPanel === "test" ? "Test run" : drawerPanel === "guide" ? "Setup" : (selected?.name ?? "Step")}
        >
          {drawerPanel === "test" ? testPanel() : drawerPanel === "guide" ? guide(false) : selected ? inspector(selected) : null}
        </Drawer>
      ) : null}
      <AlertDialog
        open={pendingDelete !== null}
        tone="danger"
        eyebrow={workflow.name}
        title={`Delete ${pendingDelete?.name ?? "step"}?`}
        description="The step comes out of the flow. The steps around it join up."
        consequences={deleteChildren ? [`Both paths and their ${plural(deleteChildren, "step")} are deleted too.`] : undefined}
        actionLabel="Delete step"
        actionVariant="danger"
        onCancel={() => {
          if (pendingDelete) focusNext.current = ids.configure(pendingDelete.id);
          setPendingDelete(null);
        }}
        onAction={() => {
          if (pendingDelete) remove(pendingDelete);
          setPendingDelete(null);
        }}
      />
      <AlertDialog
        open={deleteWorkflow}
        tone="danger"
        eyebrow="Workflows"
        title={`Delete ${workflow.name}?`}
        description="The workflow and its version history are deleted. Runs that already started finish."
        actionLabel="Delete workflow"
        actionVariant="danger"
        onCancel={() => setDeleteWorkflow(false)}
        onAction={() => {
          setDeleteWorkflow(false);
          onAction?.("delete", workflow.id);
        }}
      />
      <div role="status" aria-live="polite" className={styles.srOnly}>
        {spoken}
      </div>
      <Toast key={note?.key} open={note !== null} onClose={() => setNote(null)} title={note?.title ?? ""} status={note?.status ?? "success"} size="sm" />
    </div>
  );
}
