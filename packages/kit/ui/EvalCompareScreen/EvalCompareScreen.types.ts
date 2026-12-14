import type { Ref } from "react";
import type { KitIcon } from "../Button/lucideName";
import type { EvalCase, EvalView, EvalVersion } from "../EvalSuite/EvalSuite.types";

/** The page states in the contract (states.page), the stills the docs preview switches between. default is the results. */
export type EvalComparePageState = "default" | "loading" | "empty" | "running" | "regression" | "promoted" | "error";

/** One eval run: the same cases through the live version (baseline) and the new one (candidate). */
export interface EvalCompareRun {
  /** The page h1, e.g. "Collections agent: prompt B vs A". */
  title: string;
  /** The agent under test, e.g. "Collections agent". The breadcrumb. */
  agent: string;
  /** What the cases are, e.g. "50 sample invoices". */
  dataset: string;
  /** The version that is live now, e.g. { label: "A", metrics }. */
  baseline: EvalVersion;
  /** The version to decide on, e.g. { label: "B", metrics }. */
  candidate: EvalVersion;
  cases: EvalCase[];
  /** running shows the block's progress; done shows the results and the decision. Default "done". */
  status?: "running" | "done";
  /** 0–1 while running. */
  progress?: number;
  /** Which version is live. "candidate" is the promoted state: a "B live" Badge and the decision resolved. Default "baseline". */
  live?: "baseline" | "candidate";
  /** ISO currency for costs. Default "USD". */
  currency?: string;
  /** When the eval finished, a label shown as given, e.g. "10:41". The ApprovalCard eyebrow reads "<agent> · eval finished <finishedAt>". */
  finishedAt?: string;
}

export type EvalCompareDestination = "overview" | "customers" | "invoices" | "subscriptions" | "agents";

export interface EvalCompareWorkspace {
  name: string;
  icon?: KitIcon;
}

export interface EvalCompareUser {
  name: string;
  email?: string;
  src?: string;
}

export interface EvalCompareScreenProps {
  /** The eval run. Sample Collections agent A vs B on 50 invoices when omitted. */
  run?: EvalCompareRun;
  /** Which cases the block shows. Uncontrolled when omitted: Regressions while one waits for review, else Changed. */
  view?: EvalView;
  onViewChange?: (view: EvalView) => void;
  /** Run eval, the solid primary in the empty state. */
  onRunEval?: () => void;
  /** Re-run, outline, under the block (full width below --grid-breakpoint-sm); disabled while running. Hidden when omitted. */
  onRerun?: () => void;
  /** Accept as new expected in the case Drawer. The screen also marks the case reviewed. */
  onAcceptExpected?: (id: string) => void;
  /** Flag case in the case Drawer. The screen also marks the case reviewed. */
  onFlag?: (id: string) => void;
  /** Promote <candidate> on the ApprovalCard, the page's one solid primary. The screen shows the live state. */
  onPromote?: () => void;
  /** Keep <baseline> on the ApprovalCard. */
  onKeepCurrent?: () => void;
  /** Undo on the promoted Toast. The screen puts the decision back. */
  onUndoPromote?: () => void;
  workspace?: EvalCompareWorkspace;
  user?: EvalCompareUser;
  /** An app nav row or the Agents breadcrumb. */
  onNavigate?: (destination: EvalCompareDestination) => void;
  loading?: boolean;
  /** No eval run yet: kit Empty (first-use) with Run eval in place of the results. Also when run.cases is []. */
  empty?: boolean;
  /** The run failed to load: kit LoadError with Try again in place of the results. */
  error?: { message: string; reference?: string } | null;
  onRetry?: () => void;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}
