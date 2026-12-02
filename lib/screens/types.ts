/** A screen contract's fields the docs use (packages/kit/contracts/screens/<id>.json, "kind": "screen"). */
export interface ScreenProp {
  type: string;
  required?: boolean;
  default?: unknown;
  shape?: string;
  note?: string;
}

export interface ScreenContract {
  id: string;
  kind: string;
  /** Always "template" for a screen contract. */
  level: string;
  category: string;
  summary: string;
  intent: string;
  import: string;
  useWhen: string[];
  doNotUseWhen: string[];
  composes: string[];
  props: Record<string, ScreenProp>;
  states: Record<string, string[]>;
  a11y: { element: string; requirements: string[] };
  responsive: string[];
  doNot: string[];
  snippet: string;
}

/** The page states a screen's docs preview can switch between (contract states.page): default, loading and empty on every screen, plus live, blocked, edited, high-risk, changes-requested, drawer-open, needs-attention, filtered-empty, create-agent, new-agent-setup, past-due, invoices-tab, activity-tab, detail-open, agents-only, test-run, thinking, awaiting-approval, approved, error, incident, approvals-cleared, mitigated, resolved, running, regression or promoted where a screen lists it. */
export type ScreenState =
  | "default"
  | "loading"
  | "empty"
  | "live"
  | "blocked"
  | "edited"
  | "high-risk"
  | "changes-requested"
  | "drawer-open"
  | "needs-attention"
  | "filtered-empty"
  | "create-agent"
  | "new-agent-setup"
  | "past-due"
  | "invoices-tab"
  | "activity-tab"
  | "detail-open"
  | "agents-only"
  | "test-run"
  | "thinking"
  | "awaiting-approval"
  | "approved"
  | "error"
  | "incident"
  | "approvals-cleared"
  | "mitigated"
  | "resolved"
  | "running"
  | "regression"
  | "promoted";

/** One screen's docs page: its contract plus the page lead and a usage example. */
export interface ScreenDoc {
  /** URL slug: /screens/<slug>. The contract id. */
  slug: string;
  /** Nav and page title, e.g. "Settings / Preferences". */
  label: string;
  /** Code name, e.g. "SettingsPreferencesScreen". */
  name: string;
  contract: ScreenContract;
  /** One or two sentences: what it is. */
  lead: string;
  /** The rest of what the page says about it, shown under Usage. */
  details?: string;
  usage: string;
  /** Toolbar names for page states that mean something else on this screen, like empty shown as "Not found". */
  stateLabels?: Partial<Record<ScreenState, string>>;
}
