import type { ComponentPropsWithoutRef, ReactNode, Ref } from "react";
import type { AutonomyStop } from "../AutonomyDial/AutonomyDial.types";
import type { SelectOption } from "../Select/Select.types";
import type { SetupTask } from "../SetupGuide/SetupGuide.types";

/** One sm kit field inside the sentence. Each is named by its ariaLabel; the words around it are plain text parts. */
export type AgentSetupField =
  | { kind: "select"; id: string; ariaLabel: string; value: string; options: SelectOption[] }
  | { kind: "time"; id: string; ariaLabel: string; value: string; /** Muted text right after the field, e.g. "London". */ zone?: string }
  | { kind: "tags"; id: string; ariaLabel: string; value: string[] }
  | { kind: "currency"; id: string; ariaLabel: string; value: number | null; currency?: string; min?: number; max?: number }
  | { kind: "number"; id: string; ariaLabel: string; value: number | null; min?: number; max?: number };

/** A run of words, or one field. */
export type AgentSetupPart = string | AgentSetupField;

/** What a field hands back: a string (select, time), string[] (tags) or number | null (currency, number). */
export type AgentSetupFieldValue = string | string[] | number | null;

/** What the agent would have done for one record. */
export type AgentSetupActionKind = "send" | "ask" | "pause" | "skip";

/** The email the agent would have sent, shown in place when its row opens. */
export interface AgentSetupPreview {
  to: string;
  from?: string;
  subject: string;
  /** One paragraph per string. */
  body: string | string[];
  /** Muted line under the email, e.g. "Written from your sentence · reminder 2 of 3". */
  note?: string;
}

export interface AgentSetupAction {
  id: string;
  kind: AgentSetupActionKind;
  /** Day header the row groups under, e.g. "Mon 7 Dec · 09:00". Rows keep their given order. */
  day: string;
  /** What it would have done, e.g. "Would send reminder 2 to". */
  summary: string;
  /** Who, in heading weight after the summary, e.g. "Acme Co". */
  party?: string;
  /** Why, after a middle dot, e.g. "over $5,000". */
  detail?: string;
  /** Record id in mono, e.g. "INV-2026-0981". */
  reference?: string;
  /** Formatted amount in mono, e.g. "$1,240.00". */
  amount?: string;
  /** The email it would send. A row with a preview opens in place. */
  preview?: AgentSetupPreview;
}

/** A pass / fail check the dry run must meet before the agent can go live. */
export interface AgentSetupCheck {
  id: string;
  label: string;
  passed: boolean;
  /** Why it failed, e.g. "3 invoices have no billing contact". */
  detail?: string;
}

export interface AgentSetupDryRun {
  /** Period line, e.g. "Dry run on 9 Nov – 8 Dec · 48 overdue invoices · nothing sent". */
  period: string;
  /** Totals per filter. They can be larger than the actions passed (see onShowMore). */
  counts: { all: number; send: number; ask: number; pause: number; skip: number };
  actions: AgentSetupAction[];
  checks: AgentSetupCheck[];
}

/** Ledger filter: every action, or one kind. */
export type AgentSetupFilter = "all" | AgentSetupActionKind;

/** Native section attributes the kit sets itself (or replaces with its own prop). */
type AgentSetupOwnedKeys = "children" | "title";

/** `ref`, `className` and other native attributes land on the root `<section>`. */
export interface AgentSetupProps extends Omit<ComponentPropsWithoutRef<"section">, AgentSetupOwnedKeys> {
  /** Agent name, the block heading, e.g. "Dunning agent". */
  title: string;
  /** Neutral Badge after the title, e.g. "Draft". */
  badge?: string;
  description?: string;
  sentenceTitle?: string;
  sentenceHint?: string;
  /** The job as one sentence: words and sm fields. */
  sentence: AgentSetupPart[];
  /** The limits as a second sentence. */
  limits?: AgentSetupPart[];
  onFieldChange?: (id: string, value: AgentSetupFieldValue) => void;
  /** Body of the closed More settings Collapsible. */
  moreSettings?: ReactNode;
  /** Mono one-line summary of the hidden settings on the Collapsible row. */
  moreSettingsSummary?: string;
  autonomy?: string;
  defaultAutonomy?: string;
  onAutonomyChange?: (id: string) => void;
  autonomyOptions?: AutonomyStop[];
  dryRun?: AgentSetupDryRun;
  dryRunTitle?: string;
  /** The dry run is running: the card is busy and Run again reads Running…. */
  dryRunning?: boolean;
  dryRunError?: string;
  /** Run again (ghost), Retry on an error, and Run dry run when there is none yet. */
  onRunDryRun?: () => void;
  /** Show N more under the ledger, for the open filter. */
  onShowMore?: (filter: AgentSetupFilter) => void;
  /** Edit wording (ghost sm) under an open preview. */
  onEditWording?: (actionId: string) => void;
  setupTitle?: string;
  setupDescription?: string;
  /** SetupGuide tasks. */
  tasks: SetupTask[];
  onTaskAction?: (id: string) => void;
  /** Turn on agent: the view's one solid primary once every task is done. */
  onTurnOn?: () => void;
  turnOnLabel?: string;
  turnOnNote?: string;
  loading?: boolean;
  ref?: Ref<HTMLElement>;
}
