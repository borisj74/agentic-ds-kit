"use client";

import { useState, useSyncExternalStore } from "react";
import { Bot, CircleCheck, CreditCard, FlaskConical, LayoutGrid, Menu, Users } from "lucide-react";
import { Alert } from "../Alert";
import { ApprovalCard } from "../ApprovalCard";
import { Badge } from "../Badge";
import { Button } from "../Button";
import { Drawer } from "../Drawer";
import { Empty } from "../Empty";
import { EvalSuite } from "../EvalSuite";
import { improvements, money, ms, regressions, unreviewedRegressions } from "../EvalSuite/evalSuite.logic";
import type { EvalCase, EvalView } from "../EvalSuite/EvalSuite.types";
import { IconButton } from "../IconButton";
import { LoadError } from "../LoadError";
import { PageHeader } from "../PageHeader";
import { Skeleton } from "../Skeleton";
import { Toast } from "../Toast";
import { AppNav, type AppNavGroup } from "../shared/appNav";
import { cx } from "../shared/cx";
import { nisthaAttr } from "../shared/inspect";
import { AgentStatusMark } from "../shared/agentStatus";
import { SAMPLE_EVAL_RUN, SAMPLE_EVAL_USER, SAMPLE_EVAL_WORKSPACE } from "./evalCompare.sample";
import type { EvalCompareDestination, EvalCompareScreenProps } from "./EvalCompareScreen.types";
import styles from "./EvalCompareScreen.module.css";
import { BlurCrossfade } from "../BlurCrossfade";
import { ShimmerText } from "../ShimmerText";

export type {
  EvalCompareDestination,
  EvalComparePageState,
  EvalCompareRun,
  EvalCompareScreenProps,
  EvalCompareUser,
  EvalCompareWorkspace,
} from "./EvalCompareScreen.types";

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
    { id: "customers", label: "Customers", icon: Users },
    { id: "billing-menu", label: "Billing", icon: CreditCard, items: [
      { id: "invoices", label: "Invoices" },
      { id: "subscriptions", label: "Subscriptions" },
    ] },
    { id: "agents", label: "Agents", icon: Bot },
  ] },
];

function plural(count: number, one: string, many = `${one}s`): string {
  return `${count} ${count === 1 ? one : many}`;
}

type Review = "accepted" | "flagged";
type Note = { key: number; title: string; description?: string; status: "success" | "info"; undo?: boolean } | null;

/**
 * Screen: decide whether a new agent version is better before it rolls out. The shared Northwind app
 * nav (Agents active; in a Drawer below --grid-breakpoint-md), a PageHeader with the run, the dataset,
 * which version is live and how many cases disagree. Then the decision first: the kit ApprovalCard to
 * promote the candidate, the page's one solid primary, or a warning Alert while a regression waits for
 * review. Under it the EvalSuite block: the comparison strip (pass rate, cost per run, p50 latency,
 * each Better or Worse against the baseline), the views with counts, cases grouped by reason, and a
 * case that opens in place with both replies. Re-run for the page sits under the block. Renders its own
 * `<main>`; running, loading, empty and error are built in.
 */
export function EvalCompareScreen({
  run = SAMPLE_EVAL_RUN,
  view: viewProp,
  onViewChange,
  onRunEval,
  onRerun,
  onAcceptExpected,
  onFlag,
  onPromote,
  onKeepCurrent,
  onUndoPromote,
  workspace = SAMPLE_EVAL_WORKSPACE,
  user = SAMPLE_EVAL_USER,
  onNavigate,
  loading = false,
  empty = false,
  error = null,
  onRetry,
  className,
  ref,
}: EvalCompareScreenProps) {
  const narrow = useBelow("--grid-breakpoint-md", "64rem");
  const phone = useBelow("--grid-breakpoint-sm", "40rem");
  const [navOpen, setNavOpen] = useState(false);
  const [reviews, setReviews] = useState<Record<string, Review>>({});
  const [innerView, setInnerView] = useState<EvalView | null>(null);
  const [decision, setDecision] = useState<"promoted" | "kept" | "undone" | null>(null);

  const { baseline, candidate } = run;
  const currency = run.currency ?? "USD";
  const liveFromRun = run.live === "candidate";
  const promoted = decision === "promoted" || (liveFromRun && decision === null);
  const promoteNote: NonNullable<Note> = {
    key: 1,
    title: `${candidate.label} is live`,
    description: `${run.agent} now runs ${candidate.label} on every invoice.`,
    status: "success",
    undo: true,
  };
  const [note, setNote] = useState<Note>(null);

  /* run.live turning to candidate during the session (the app after Promote) announces it once. */
  const [seenLive, setSeenLive] = useState(liveFromRun);
  if (seenLive !== liveFromRun) {
    setSeenLive(liveFromRun);
    if (liveFromRun && decision === null) setNote((current) => ({ ...promoteNote, key: (current?.key ?? 0) + 1 }));
  }

  const cases: EvalCase[] = run.cases.map((c) => {
    const review = reviews[c.id];
    if (!review) return c;
    return review === "accepted" ? { ...c, accepted: true } : { ...c, flagged: true };
  });
  const running = run.status === "running";
  const regressed = regressions(cases);
  const unreviewed = unreviewedRegressions(cases);
  const disagree = regressed.length + improvements(cases).length;
  const view = viewProp ?? innerView ?? (!running && unreviewed.length > 0 ? "regressions" : "changed");
  const isEmpty = empty || run.cases.length === 0;
  const blocked = loading || Boolean(error) || isEmpty;

  function go(destination: EvalCompareDestination) {
    setNavOpen(false);
    onNavigate?.(destination);
  }

  function say(next: Omit<NonNullable<Note>, "key">) {
    setNote((current) => ({ ...next, key: (current?.key ?? 0) + 1 }));
  }

  function setView(next: EvalView) {
    if (viewProp === undefined) setInnerView(next);
    onViewChange?.(next);
  }

  function review(id: string, kind: Review) {
    setReviews((current) => ({ ...current, [id]: kind }));
    if (kind === "accepted") onAcceptExpected?.(id);
    else onFlag?.(id);
  }

  function promote() {
    setDecision("promoted");
    say(promoteNote);
    onPromote?.();
  }

  function keep() {
    setDecision("kept");
    say({ title: `${baseline.label} stays live`, description: `${candidate.label} is not rolled out.`, status: "info" });
    onKeepCurrent?.();
  }

  function undo() {
    setDecision("undone");
    onUndoPromote?.();
  }

  /* ----- Header ----- */

  const liveLabel = promoted ? candidate.label : baseline.label;
  const subtitleParts = [run.dataset, `${baseline.label} live now, ${candidate.label} new`];
  if (promoted) subtitleParts[1] = `${candidate.label} live, ${baseline.label} before`;
  // While the run runs its word shimmers (kit ShimmerText), then crossfades to the disagreement count.
  const runWord = running ? "Running" : `${plural(disagree, "case")} disagree`;
  const subtitle = blocked ? (
    subtitleParts.join(" · ")
  ) : (
    <>
      {subtitleParts.join(" · ")}
      {" · "}
      <BlurCrossfade contentKey={`${running ? "running" : "rest"}|${runWord}`}>
        {running ? <ShimmerText className={styles.liveWord}>{runWord}</ShimmerText> : runWord}
      </BlurCrossfade>
    </>
  );

  const header = (
    <div className="layout-header">
      <PageHeader
        title={run.title}
        subtitle={subtitle}
        breadcrumbs={[{ label: "Agents", onClick: () => go("agents") }, { label: run.agent }]}
        actions={
          <>
            {narrow ? (
              <IconButton icon={Menu} ariaLabel="Menu" appearance="ghost" mode="neutral" aria-expanded={navOpen} onClick={() => setNavOpen(true)} />
            ) : null}
            {loading || error ? null : (
              <Badge size="sm" tone={promoted ? "success" : "neutral"} icon={promoted ? CircleCheck : undefined}>
                {`${liveLabel} live`}
              </Badge>
            )}
          </>
        }
      />
    </div>
  );

  /* ----- Decision ----- */

  const b = baseline.metrics;
  const c = candidate.metrics;
  const passPts = Math.round((c.passRate - b.passRate) * 1000) / 10;
  const costDiff = c.avgCost - b.avgCost;
  const costPct = Math.round((costDiff / (b.avgCost || 1)) * 100);
  const speedDiff = (b.p50LatencyMs - c.p50LatencyMs) / 1000;
  const riskLine =
    regressed.length === 0
      ? `None: every case that passed with ${baseline.label} passes with ${candidate.label}.`
      : `${plural(regressed.length, "regression")}: ${regressed
          .map((x) => `${x.id} ${x.accepted ? "accepted as new expected" : "flagged for follow-up"}`)
          .join(", ")}.`;

  let decisionPanel = null;
  if (!running && unreviewed.length > 0) {
    const first = unreviewed[0];
    decisionPanel = (
      <Alert variant="warning" title={`Review ${plural(unreviewed.length, "regression")} before you promote`}>
        {unreviewed.length === 1
          ? `${first.id} passed with ${baseline.label} and fails with ${candidate.label}. Open it in the table, then accept ${candidate.label}'s answer or flag the case.`
          : `${unreviewed.map((x) => x.id).join(", ")} passed with ${baseline.label} and fail with ${candidate.label}. Open each in the table, then accept or flag it.`}
      </Alert>
    );
  } else if (!running) {
    decisionPanel = (
      <ApprovalCard
        eyebrow={
          <>
            <AgentStatusMark status="needs-you" />
            {/* Below sm the page already names the agent (breadcrumb, title), so the eyebrow keeps to when, on one line. */}
            <span className={styles.eyebrowText}>
              {run.finishedAt ? (phone ? `· eval finished ${run.finishedAt}` : `${run.agent} · eval finished ${run.finishedAt}`) : run.agent}
            </span>
          </>
        }
        title={`Promote ${candidate.label} to live?`}
        description={`${candidate.label} replaces ${baseline.label} for every ${run.agent} run. You can switch back from this page.`}
        risk={regressed.length > 0 ? "medium" : "low"}
        facts={[
          {
            label: "Gain",
            value: `${passPts >= 0 ? "+" : "−"}${Math.abs(passPts)} pts correct (${Math.round(b.passRate * 100)}% to ${Math.round(c.passRate * 100)}%), ${
              speedDiff >= 0 ? `${speedDiff.toFixed(1)} s faster` : `${Math.abs(speedDiff).toFixed(1)} s slower`
            } (${ms(c.p50LatencyMs)})`,
          },
          {
            label: "Cost",
            value: `${costDiff >= 0 ? "+" : "−"}${money(Math.abs(costDiff), currency)} per run (${costPct >= 0 ? "+" : "−"}${Math.abs(costPct)}%)`,
          },
          { label: "Regression risk", value: riskLine },
        ]}
        action={{
          kind: "diff",
          file: "agents/collections.yaml",
          lines: [
            { type: "context", text: `agent: ${run.agent}` },
            { type: "remove", text: `prompt: ${baseline.label}` },
            { type: "add", text: `prompt: ${candidate.label}` },
          ],
        }}
        status={promoted ? "approved" : decision === "kept" ? "denied" : "pending"}
        resolvedBy="you"
        resolvedAt="just now"
        approveLabel={`Promote ${candidate.label}`}
        denyLabel={`Keep ${baseline.label}`}
        onApprove={promote}
        onDeny={keep}
      />
    );
  }

  /* ----- Page ----- */

  let body;
  if (error) {
    body = <LoadError size="lg" message={error.message} reference={error.reference} onRetry={onRetry} />;
  } else if (loading) {
    body = (
      <>
        <div className="layout-metrics">
          {[0, 1, 2].map((key) => (
            <Skeleton key={key} layout="card" lines={2} label={key === 0 ? "Loading eval" : undefined} />
          ))}
        </div>
        <Skeleton layout="list" lines={8} />
        <Skeleton layout="card" lines={4} />
      </>
    );
  } else if (isEmpty) {
    body = (
      <Empty
        kind="first-use"
        size="lg"
        icon={FlaskConical}
        title="No eval runs yet"
        description={`Run ${baseline.label} and ${candidate.label} on the same ${run.dataset} to see which one does better before you roll it out.`}
        actions={
          <Button appearance="solid" mode="primary" iconStart="Play" onClick={onRunEval}>
            Run eval
          </Button>
        }
      />
    );
  } else {
    const suite = (
      <EvalSuite
        title={`${baseline.label} vs ${candidate.label} on ${run.dataset}`}
        baseline={baseline}
        candidate={candidate}
        cases={cases}
        view={view}
        onViewChange={setView}
        onAcceptExpected={(id) => review(id, "accepted")}
        onFlag={(id) => review(id, "flagged")}
        status={running ? "running" : "done"}
        progress={run.progress ?? 0}
        currency={currency}
        // The decision above states the gain and cost once the run is done; while it runs the strip shows the numbers so far.
        showSummary={running}
      />
    );
    // Verdict first: the decision leads the page at every width and the full content width, then the
    // evidence, then Re-run for the whole page under it.
    body = (
      <>
        {decisionPanel ? (
          <aside className={styles.decision} aria-label="Decision">
            {decisionPanel}
          </aside>
        ) : null}
        {suite}
        {onRerun ? (
          <div className={styles.rerun}>
            <Button appearance="outline" mode="neutral" iconStart="RotateCcw" block={phone} disabled={running} onClick={onRerun}>
              Re-run
            </Button>
          </div>
        ) : null}
      </>
    );
  }

  return (
    <div
      ref={ref}
      {...nisthaAttr("eval-compare")}
      className={cx("layout-shell layout-shell--inset layout-shell--viewport", styles.shell, className)}
    >
      <div className={cx("layout-app", narrow && styles.appNarrow)}>
        {narrow ? null : (
          <AppNav label="App" workspace={workspace} groups={NAV} active="agents" onNavigate={(id) => go(id as EvalCompareDestination)} user={user} />
        )}
        <main className={cx("layout-canvas layout-canvas--sticky-header", styles.page)} aria-label={run.title} aria-busy={loading || running || undefined}>
          {header}
          <div className={cx("layout-content", styles.body)}>{body}</div>
        </main>
      </div>
      {narrow ? (
        <Drawer open={navOpen} onClose={() => setNavOpen(false)} side="left" size="sm" title={workspace.name} eyebrow="App">
          <AppNav label="App" workspace={workspace} groups={NAV} active="agents" onNavigate={(id) => go(id as EvalCompareDestination)} user={user} inDrawer />
        </Drawer>
      ) : null}
      <Toast
        key={note?.key}
        open={note !== null}
        onClose={() => setNote(null)}
        title={note?.title ?? ""}
        description={note?.description}
        status={note?.status ?? "success"}
        actionLabel={note?.undo ? "Undo" : undefined}
        onAction={note?.undo ? undo : undefined}
        size={note?.undo ? "lg" : "sm"}
      />
    </div>
  );
}
