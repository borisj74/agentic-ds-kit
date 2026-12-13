"use client";

import { useState, useSyncExternalStore } from "react";
import { Bot, ClipboardList, LayoutGrid, Link as LinkIcon, Menu, RotateCcw } from "lucide-react";
import type { AgentPlanStep } from "../AgentPlan/AgentPlan.types";
import { Alert } from "../Alert";
import { Drawer } from "../Drawer";
import { Empty } from "../Empty";
import { IconButton } from "../IconButton";
import { PageHeader } from "../PageHeader";
import { PlanReview } from "../PlanReview";
import type { PlanReviewDecision } from "../PlanReview/PlanReview.types";
import type { ChangeItem } from "../ChangeSummary/ChangeSummary.types";
import { AppNav, type AppNavGroup } from "../shared/appNav";
import { Skeleton } from "../Skeleton";
import { cx } from "../shared/cx";
import { nisthaAttr } from "../shared/inspect";
import { SAMPLE_PLAN, SAMPLE_PLAN_USER, SAMPLE_PLAN_WORKSPACE } from "./planReview.sample";
import type { PlanReviewScreenDestination, PlanReviewScreenProps } from "./PlanReviewScreen.types";
import styles from "./PlanReviewScreen.module.css";

export type {
  PlanReviewScreenDestination,
  PlanReviewScreenPlan,
  PlanReviewScreenProps,
  PlanReviewScreenUser,
  PlanReviewScreenWorkspace,
} from "./PlanReviewScreen.types";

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

/** Where the plan stands, as the subtitle names it. "edited" is a pending plan whose working copy differs. */
type PlanStanding = PlanReviewDecision | "edited";

/**
 * The PageHeader subtitle for each standing: who proposes how many steps, on what, for whom and when.
 * A pending, unedited plan reads as one sentence; the others lead with the standing.
 */
const SUBTITLE: Record<PlanStanding, (p: { steps: string; on: string; agent: string; owner: string; at: string }) => string> = {
  pending: ({ steps, on, agent, owner, at }) =>
    `${agent} proposes ${steps}${on} for ${owner} · ${at}. Nothing runs until you approve.`,
  edited: ({ steps, on, agent, owner, at }) =>
    `Edited · ${steps}${on} · ${agent} for ${owner} · ${at}. Nothing runs until you approve.`,
  approved: ({ steps, on, agent, owner, at }) => `Approved · ${steps}${on} · ${agent} for ${owner} · ${at}`,
  "changes-requested": ({ steps, on, agent, at }) => `Changes requested · sent back to ${agent} · ${steps}${on} · ${at}`,
  rejected: ({ steps, on, agent, owner, at }) => `Rejected · ${steps}${on} · ${agent} for ${owner} · ${at}`,
};

function plural(count: number, word: string) {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

function sameStep(a: AgentPlanStep, b: AgentPlanStep) {
  return JSON.stringify(a) === JSON.stringify(b);
}

/** What the working copy changed against the saved plan, in words: "1 step removed · order changed". */
function editSummary(saved: AgentPlanStep[], working: AgentPlanStep[]): string | null {
  const savedById = new Map(saved.map((step) => [step.id, step]));
  const workingIds = new Set(working.map((step) => step.id));
  const removed = saved.filter((step) => !workingIds.has(step.id)).length;
  const added = working.filter((step) => !savedById.has(step.id)).length;
  const edited = working.filter((step) => {
    const before = savedById.get(step.id);
    return before !== undefined && !sameStep(before, step);
  }).length;
  const keptSaved = saved.filter((step) => workingIds.has(step.id)).map((step) => step.id);
  const keptWorking = working.filter((step) => savedById.has(step.id)).map((step) => step.id);
  const moved = keptSaved.join() !== keptWorking.join();
  const parts = [
    edited ? `${plural(edited, "step")} edited` : null,
    added ? `${plural(added, "step")} added` : null,
    removed ? `${plural(removed, "step")} removed` : null,
    moved ? "order changed" : null,
  ].filter(Boolean);
  if (!parts.length) return null;
  const text = parts.join(" · ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/**
 * Screen: an agent's plan before it runs, as a whole page. An app SideNav (in a Drawer below
 * --grid-breakpoint-md), a PageHeader with the plan's status, size, estimate, agent and owner, and
 * the PlanReview block: the steps with risk, why, edit, remove and reorder, what the plan changes
 * with the estimate, the autonomy for this run, and Reject, Request changes and Approve plan pinned
 * at the bottom. An Alert above the block says when a step is High risk or the plan has unsaved
 * edits. Renders its own `<main>`; loading and empty are built in.
 */
export function PlanReviewScreen({
  plan = SAMPLE_PLAN,
  steps: stepsProp,
  onEditStep,
  onRemoveStep,
  onReorder,
  onAutonomyChange,
  onApprove,
  onReject,
  onRequestChanges,
  workspace = SAMPLE_PLAN_WORKSPACE,
  user = SAMPLE_PLAN_USER,
  onNavigate,
  loading = false,
  empty = false,
  className,
  ref,
}: PlanReviewScreenProps) {
  const narrow = useBelow("--grid-breakpoint-md", "64rem");
  const [navOpen, setNavOpen] = useState(false);
  const [working, setWorking] = useState<AgentPlanStep[]>(stepsProp ?? plan.steps);
  const [localDecision, setLocalDecision] = useState<PlanReviewDecision>("pending");
  const [localNote, setLocalNote] = useState<string>();

  const decision = plan.decision ?? localDecision;
  const decisionNote = plan.decisionNote ?? localNote;
  const pending = decision === "pending";
  const noPlan = empty || plan.steps.length === 0;
  const edits = pending ? editSummary(plan.steps, working) : null;
  const highRisk = working.map((step, index) => ({ step, index })).filter(({ step }) => step.risk === "high");

  function go(destination: PlanReviewScreenDestination) {
    setNavOpen(false);
    onNavigate?.(destination);
  }

  /** PlanReview hands back the whole list; tell the app which one thing changed. */
  function changeSteps(next: AgentPlanStep[]) {
    const before = working;
    setWorking(next);
    if (next.length < before.length) {
      const ids = new Set(next.map((step) => step.id));
      before.filter((step) => !ids.has(step.id)).forEach((step) => onRemoveStep?.(step.id));
      return;
    }
    if (next.length > before.length) {
      const ids = new Set(before.map((step) => step.id));
      next.filter((step) => !ids.has(step.id)).forEach((step) => onEditStep?.(step));
      return;
    }
    if (next.some((step, index) => step.id !== before[index]?.id)) {
      onReorder?.(next.map((step) => step.id));
      return;
    }
    next.forEach((step, index) => {
      if (!sameStep(step, before[index])) onEditStep?.(step);
    });
  }

  function stamp() {
    return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }

  const changes: ChangeItem[] = [
    ...(plan.changes ?? []),
    {
      id: "estimate-time",
      label: "Run time, estimated",
      before: "0 min",
      after: plan.estimate.time,
      delta: `+${plan.estimate.time.replace(/^~/, "")}`,
      direction: "up",
      sentiment: "neutral",
    },
    {
      id: "estimate-cost",
      label: "Run cost, estimated",
      before: "$0.00",
      after: plan.estimate.cost,
      delta: `+${plan.estimate.cost.replace(/^~/, "")}`,
      direction: "up",
      sentiment: "neutral",
    },
  ];

  const subtitle = loading
    ? undefined
    : noPlan
      ? `No plan yet · ${plan.agent} for ${plan.owner.name}`
      : SUBTITLE[edits ? "edited" : decision]({
          steps: plural(working.length, "step"),
          on: plan.target ? ` on ${plan.target}` : "",
          agent: plan.agent,
          owner: plan.owner.name,
          at: plan.proposedAt,
        });

  const nav = (
    <AppNav
      label="App"
      workspace={workspace}
      groups={NAV}
      active="runs"
      onNavigate={(id) => go(id as PlanReviewScreenDestination)}
      user={user}
      inDrawer={narrow}
    />
  );

  let body;
  if (loading) {
    body = (
      <div className={cx("layout-split--primary", styles.loading)}>
        <Skeleton layout="card" lines={8} label="Loading plan" />
        <div className={styles.loadingSide}>
          <Skeleton layout="card" lines={4} label="" />
          <Skeleton layout="card" lines={4} label="" />
        </div>
      </div>
    );
  } else if (noPlan) {
    body = (
      <Empty
        kind="no-data"
        icon={ClipboardList}
        title="No plan yet"
        description={`${plan.agent} hasn't proposed steps for this run. They show here when it has, ready for you to review.`}
        outlined
      />
    );
  } else {
    body = (
      <>
        {highRisk.length && pending ? (
          <Alert
            variant="warning"
            title={
              highRisk.length === 1
                ? `High risk step: ${highRisk[0].step.label}`
                : `${highRisk.length} high risk steps in this plan`
            }
          >
            {highRisk
              .map(({ step, index }) =>
                step.needsApproval
                  ? `Step ${index + 1} waits for your OK before it runs.`
                  : `Step ${index + 1} runs without asking. Edit it to need approval, or set autonomy to Ask always.`,
              )
              .join(" ")}
          </Alert>
        ) : null}
        {edits ? (
          <Alert
            variant="info"
            title="Plan edited, not saved"
            action={{ label: "Undo changes", icon: RotateCcw, onClick: () => changeSteps(plan.steps) }}
          >
            {`${edits}. Approve plan saves the plan with your changes.`}
          </Alert>
        ) : null}
        <PlanReview
          className={styles.review}
          title={plan.question ?? "Run this plan?"}
          planTitle={plan.planTitle}
          agent={plan.agent}
          target={plan.target}
          steps={working}
          onStepsChange={changeSteps}
          reorderable
          changes={changes}
          changesPeriod={plan.changesPeriod ?? "Expected after the run"}
          defaultAutonomy={plan.autonomy ?? "risk"}
          autonomyOptions={plan.autonomyOptions}
          onAutonomyChange={onAutonomyChange}
          stickyDecision
          decision={decision}
          decisionNote={decisionNote}
          onApprove={(approval) => {
            setLocalDecision("approved");
            setLocalNote(`by you · ${stamp()}`);
            onApprove?.(approval);
          }}
          onRequestChanges={(note) => {
            setLocalDecision("changes-requested");
            setLocalNote(`Sent to ${plan.agent} · ${stamp()} · “${note}”`);
            onRequestChanges?.(note);
          }}
          onReject={() => {
            setLocalDecision("rejected");
            setLocalNote(`by you · ${stamp()}`);
            onReject?.();
          }}
        />
      </>
    );
  }

  return (
    <div
      ref={ref}
      {...nisthaAttr("plan-review")}
      className={cx("layout-shell layout-shell--inset layout-shell--viewport", styles.shell, className)}
    >
      <div className={cx("layout-app", narrow && styles.appNarrow)}>
        {narrow ? null : nav}
        <main
          className={cx("layout-canvas layout-canvas--sticky-header", styles.page)}
          aria-label={`Plan: ${plan.title}`}
          aria-busy={loading || undefined}
        >
          <div className="layout-header">
            <PageHeader
              title={plan.title}
              breadcrumbs={[{ label: "Runs", onClick: () => go("runs") }, { label: plan.title }]}
              subtitle={subtitle}
              actions={
                narrow ? (
                  <IconButton
                    icon={Menu}
                    ariaLabel="Menu"
                    appearance="ghost"
                    mode="neutral"
                    aria-expanded={navOpen}
                    onClick={() => setNavOpen(true)}
                  />
                ) : undefined
              }
              overflowActions={[
                {
                  id: "copy",
                  label: "Copy plan link",
                  icon: LinkIcon,
                  onSelect: () => void navigator.clipboard?.writeText(window.location.href),
                },
              ]}
            />
          </div>
          <div className={cx("layout-content", styles.body)}>{body}</div>
        </main>
      </div>
      {narrow ? (
        <Drawer open={navOpen} onClose={() => setNavOpen(false)} side="left" size="sm" title={workspace.name} eyebrow="App">
          {nav}
        </Drawer>
      ) : null}
    </div>
  );
}
