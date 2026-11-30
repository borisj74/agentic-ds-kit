"use client";

import { useState, useSyncExternalStore } from "react";
import {
  Bot,
  CircleCheck,
  CircleX,
  Clock,
  CreditCard,
  ExternalLink,
  FileText,
  LayoutGrid,
  Menu,
  MessageSquareWarning,
  RotateCw,
  Send,
  Users,
} from "lucide-react";
import { ActivityFeed } from "../ActivityFeed";
import type { ActivityAgentEvent } from "../ActivityFeed/ActivityFeed.types";
import { AgentTrail } from "../AgentTrail";
import { Alert } from "../Alert";
import { ApprovalCard } from "../ApprovalCard";
import { Badge } from "../Badge";
import type { BadgeTone } from "../Badge/Badge.types";
import { Button } from "../Button";
import type { KitIcon } from "../Button/lucideName";
import { Card } from "../Card";
import { Drawer } from "../Drawer";
import { Empty } from "../Empty";
import { IconButton } from "../IconButton";
import { LineChart } from "../LineChart";
import { ListView } from "../ListView";
import type { ListViewItem } from "../ListView/ListView.types";
import { LoadError } from "../LoadError";
import { PageHeader } from "../PageHeader";
import { Scoreboard } from "../Scoreboard";
import { Scorecard } from "../Scorecard";
import type { ScorecardProps } from "../Scorecard/Scorecard.types";
import { SegmentedControl } from "../SegmentedControl";
import { Skeleton } from "../Skeleton";
import { Toast } from "../Toast";
import { AppNav, withBadge, type AppNavGroup } from "../shared/appNav";
import { cx } from "../shared/cx";
import { nisthaAttr } from "../shared/inspect";
import {
  SAMPLE_BILLING_OPS_ACTIVITY,
  SAMPLE_BILLING_OPS_APPROVALS,
  SAMPLE_BILLING_OPS_ATTENTION,
  SAMPLE_BILLING_OPS_CHART,
  SAMPLE_BILLING_OPS_METRICS,
  SAMPLE_BILLING_OPS_USER,
  SAMPLE_BILLING_OPS_WORKSPACE,
} from "./billingOps.sample";
import type {
  BillingOpsAction,
  BillingOpsApprovalStatus,
  BillingOpsAttentionItem,
  BillingOpsAttentionKind,
  BillingOpsCommandCenterScreenProps,
  BillingOpsDestination,
  BillingOpsNavigateDetail,
  BillingOpsRange,
  BillingOpsSeverity,
} from "./BillingOpsCommandCenterScreen.types";
import styles from "./BillingOpsCommandCenterScreen.module.css";

export type {
  BillingOpsAction,
  BillingOpsActivity,
  BillingOpsApproval,
  BillingOpsApprovalStatus,
  BillingOpsAttentionItem,
  BillingOpsAttentionKind,
  BillingOpsChart,
  BillingOpsCommandCenterScreenProps,
  BillingOpsDestination,
  BillingOpsIncident,
  BillingOpsMetric,
  BillingOpsNavigateDetail,
  BillingOpsOpenKind,
  BillingOpsRange,
  BillingOpsRunStep,
  BillingOpsSeverity,
  BillingOpsUser,
  BillingOpsWorkspace,
} from "./BillingOpsCommandCenterScreen.types";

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

const RANGES: { value: BillingOpsRange; label: string; subtitle: string }[] = [
  { value: "today", label: "Today", subtitle: "Today so far" },
  { value: "7d", label: "7d", subtitle: "Last 7 days" },
  { value: "30d", label: "30d", subtitle: "Month to date" },
];

const SEVERITY: Record<BillingOpsSeverity, { label: string; tone: BadgeTone }> = {
  critical: { label: "Critical", tone: "danger" },
  high: { label: "High", tone: "warning" },
  medium: { label: "Medium", tone: "neutral" },
};

const KIND: Record<BillingOpsAttentionKind, { group: string; icon: KitIcon; noun: string }> = {
  "failed-run": { group: "Failed runs", icon: CircleX, noun: "Failed run" },
  dispute: { group: "Disputes", icon: MessageSquareWarning, noun: "Dispute" },
  overdue: { group: "Overdue accounts", icon: Clock, noun: "Overdue account" },
};

const RISK_WORD = { low: "Low risk", medium: "Medium risk", high: "High risk" } as const;
const RISK_TONE: Record<keyof typeof RISK_WORD, BadgeTone> = { low: "neutral", medium: "warning", high: "danger" };

const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

function plural(count: number, word: string): string {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

type Open = { kind: "attention" | "approval"; id: string } | null;
type Note = { key: number; title: string; description?: string; status: "success" | "info" } | null;

/**
 * Screen: the morning page of a billing operations lead. The shared Northwind app nav (Overview
 * active; in a Drawer below --grid-breakpoint-md), a PageHeader with a Today / 7d / 30d range and the
 * one solid primary (Retry failed runs while any run failed, New invoice otherwise), a danger Alert
 * when a payment run failed, four Scorecards (Billed, Collected, Overdue, Failed payments), then
 * Needs attention (failed runs, disputes and overdue accounts with a severity Badge) and the Billed
 * against Collected LineChart beside a rail with Waiting on you (agent actions to approve) and the
 * agents' activity. A row opens a Drawer with the run, the account or the ApprovalCard and its next
 * actions. The rail moves under the main column below --grid-breakpoint-lg. Renders its own `<main>`;
 * loading, all clear and error are built in.
 */
export function BillingOpsCommandCenterScreen({
  metrics: metricsProp,
  attention = SAMPLE_BILLING_OPS_ATTENTION,
  approvals = SAMPLE_BILLING_OPS_APPROVALS,
  activity = SAMPLE_BILLING_OPS_ACTIVITY,
  chart: chartProp,
  incident = null,
  range: rangeProp,
  defaultRange = "30d",
  onRangeChange,
  onOpen,
  onApprove,
  onDeny,
  onAction,
  onNavigate,
  workspace = SAMPLE_BILLING_OPS_WORKSPACE,
  user = SAMPLE_BILLING_OPS_USER,
  loading = false,
  error = null,
  onRetry,
  className,
  ref,
}: BillingOpsCommandCenterScreenProps) {
  const narrow = useBelow("--grid-breakpoint-md", "64rem");
  const phone = useBelow("--grid-breakpoint-sm", "40rem");
  const [navOpen, setNavOpen] = useState(false);
  const [localRange, setLocalRange] = useState<BillingOpsRange>(defaultRange);
  const [open, setOpen] = useState<Open>(null);
  const [decided, setDecided] = useState<Record<string, BillingOpsApprovalStatus>>({});
  /* All approvals already decided when the page opens (approvals-cleared): say so once. */
  const [note, setNote] = useState<Note>(() =>
    approvals.length > 0 && approvals.every((approval) => approval.status && approval.status !== "pending")
      ? { key: 0, title: "All caught up", description: `${plural(approvals.length, "agent action")} decided today.`, status: "success" }
      : null,
  );

  const range = rangeProp ?? localRange;
  const metrics = metricsProp ?? SAMPLE_BILLING_OPS_METRICS[range];
  const chart = chartProp ?? SAMPLE_BILLING_OPS_CHART[range];
  const statusOf = (id: string, given?: BillingOpsApprovalStatus) => decided[id] ?? given ?? "pending";
  const pending = approvals.filter((approval) => statusOf(approval.id, approval.status) === "pending");
  const failedRuns = attention.filter((item) => item.kind === "failed-run");
  const overdueAccounts = attention.filter((item) => item.kind === "overdue");
  const affected = new Set(incident?.affectedIds ?? []);
  const blocked = loading || Boolean(error);

  function go(destination: BillingOpsDestination, detail?: BillingOpsNavigateDetail) {
    setNavOpen(false);
    setOpen(null);
    onNavigate?.(destination, detail);
  }

  function changeRange(next: BillingOpsRange) {
    setLocalRange(next);
    onRangeChange?.(next);
  }

  function openRow(kind: "attention" | "approval", id: string) {
    setOpen({ kind, id });
    onOpen?.(kind, id);
  }

  /* Each note gets a new key, so the same words announce again. */
  function say(next: Omit<NonNullable<Note>, "key">) {
    setNote((current) => ({ ...next, key: (current?.key ?? 0) + 1 }));
  }

  function act(action: BillingOpsAction, id?: string, toast?: string) {
    onAction?.(action, id);
    if (toast) say({ title: toast, status: "info" });
  }

  function decide(id: string, status: "approved" | "denied") {
    const approval = approvals.find((item) => item.id === id);
    setDecided((current) => ({ ...current, [id]: status }));
    if (status === "approved") onApprove?.(id);
    else onDeny?.(id);
    const left = pending.filter((item) => item.id !== id).length;
    say({
      title: left === 0 ? "All caught up" : status === "approved" ? "Approved" : "Denied",
      description: left === 0 ? "Nothing is waiting on you." : approval?.title,
      status: status === "approved" || left === 0 ? "success" : "info",
    });
  }

  /* ----- Header ----- */

  const navButton = narrow ? (
    <IconButton icon={Menu} ariaLabel="Menu" appearance="ghost" mode="neutral" aria-expanded={navOpen} onClick={() => setNavOpen(true)} />
  ) : null;

  /* Exactly one solid primary: Retry failed runs while any run failed, New invoice otherwise. */
  const primary = failedRuns.length ? (
    <Button
      appearance="solid"
      mode="primary"
      iconStart={RotateCw}
      disabled={blocked}
      onClick={() => act("retry-runs", undefined, `Retrying ${plural(failedRuns.length, "payment run")}`)}
    >
      {blocked ? "Retry failed runs" : `Retry failed runs (${failedRuns.length})`}
    </Button>
  ) : (
    <Button appearance="solid" mode="primary" iconStart={FileText} disabled={blocked} onClick={() => act("new-invoice")}>
      New invoice
    </Button>
  );

  const header = (
    <div className={cx("layout-header", styles.header)}>
      <PageHeader
        className={styles.pageHeader}
        title="Billing operations"
        subtitle={RANGES.find((item) => item.value === range)?.subtitle}
        actions={
          <>
            {navButton}
            {phone ? null : (
              <SegmentedControl
                ariaLabel="Date range"
                size="sm"
                items={RANGES.map(({ value, label }) => ({ value, label }))}
                value={range}
                disabled={blocked}
                onChange={(value) => changeRange(value as BillingOpsRange)}
              />
            )}
            {primary}
          </>
        }
      />
      {phone ? (
        <SegmentedControl
          ariaLabel="Date range"
          size="sm"
          fullWidth
          items={RANGES.map(({ value, label }) => ({ value, label }))}
          value={range}
          disabled={blocked}
          onChange={(value) => changeRange(value as BillingOpsRange)}
        />
      ) : null}
    </div>
  );

  /* ----- Incident ----- */

  const incidentAlert = incident ? (
    <Alert
      variant="danger"
      placement="page"
      title={incident.title}
      action={{ label: "View run", appearance: "outline", onClick: () => openRow("attention", incident.runId) }}
    >
      {incident.description}
    </Alert>
  ) : null;

  /* ----- KPIs ----- */

  /* Overdue leads as the hero card (lg, a reference sparkline with the range's dates, and how late
     the oldest overdue account is); the other figures sit beside it as a divided strip of sm cards.
     During an incident Failed payments carries a danger Run failed Badge. */
  const dates: [string, string] = [chart.labels[0] ?? "", chart.labels[chart.labels.length - 1] ?? ""];
  const oldestLate = overdueAccounts.find((item) => item.meta)?.meta;

  const scorecard = (metric: (typeof metrics)[number], size: ScorecardProps["size"]): ScorecardProps => ({
    label: metric.label,
    value: metric.value,
    delta: metric.delta,
    trend: metric.trend,
    goodWhen: metric.goodWhen,
    hint: metric.hint,
    sparkline: metric.sparkline,
    size,
    ...(incident && metric.id === "failed" ? { badge: "Run failed", badgeTone: "danger" as const } : {}),
  });

  const hero = metrics.find((metric) => metric.id === "overdue");
  const rest = metrics.filter((metric) => metric !== hero);
  const kpis = hero ? (
    <div className={cx("layout-split--secondary", styles.kpis)} role="group" aria-label="Key figures">
      <Scorecard
        fill
        {...scorecard(hero, phone ? "md" : "lg")}
        hint={[hero.hint, oldestLate ? `oldest ${oldestLate}` : undefined].filter(Boolean).join(" · ") || undefined}
        {...(dates[0] ? { sparklineVariant: "reference" as const, sparklineDates: dates, highlightLast: 3 } : {})}
      />
      <Scoreboard aria-label="More figures" appearance="divided" items={rest.map((metric) => scorecard(metric, "sm"))} />
    </div>
  ) : (
    <Scoreboard aria-label="Key figures" items={metrics.map((metric) => scorecard(metric, phone ? "sm" : "md"))} />
  );

  /* ----- Needs attention ----- */

  const attentionGroups = [
    ...(incident && affected.size ? [{ id: "affected", label: `Affected by ${attention.find((item) => item.id === incident.runId)?.runId ?? "the failed run"}` }] : []),
    ...(Object.keys(KIND) as BillingOpsAttentionKind[])
      .filter((kind) => attention.some((item) => item.kind === kind && !affected.has(item.id)))
      .map((kind) => ({ id: kind, label: KIND[kind].group })),
  ];

  const attentionRow = (item: BillingOpsAttentionItem): ListViewItem => {
    const hit = affected.has(item.id);
    const severity = SEVERITY[item.severity];
    return {
      id: item.id,
      group: hit ? "affected" : item.kind,
      primary: item.title,
      secondary: item.detail,
      note: hit ? "Run failed" : undefined,
      noteTone: hit ? "danger" : undefined,
      icon: KIND[item.kind].icon,
      iconTone: hit || item.severity === "critical" ? "danger" : undefined,
      value: money.format(item.amount),
      badge: severity.label,
      badgeTone: severity.tone,
      meta: item.meta,
      metaTone: item.kind === "overdue" && item.severity !== "medium" ? "danger" : undefined,
    };
  };

  const needsAttention = (
    <Card title={attention.length ? `${plural(attention.length, "item")} need a person` : "Needs attention"} headingLevel={2} size={phone ? "sm" : "md"} flush>
      <ListView
        label="Needs attention, by severity"
        size="sm"
        interaction="drill"
        truncate="secondary"
        groups={attentionGroups}
        items={attentionGroups.flatMap((group) =>
          attention.filter((item) => (group.id === "affected" ? affected.has(item.id) : item.kind === group.id && !affected.has(item.id))).map(attentionRow),
        )}
        onOpen={(id) => openRow("attention", id)}
        empty={{ title: "All clear today", description: "No failed runs, disputes or big overdue accounts.", icon: CircleCheck }}
      />
    </Card>
  );

  /* ----- Chart ----- */

  const cash = (
    <LineChart
      title={chart.title}
      description={`Billed and collected, cumulative · ${RANGES.find((item) => item.value === range)?.subtitle.toLowerCase()}`}
      variant="area"
      labels={chart.labels}
      series={[
        { label: "Billed", data: chart.billed },
        { label: "Collected", data: chart.collected },
      ]}
      height={phone ? 160 : 240}
      includeZero
    />
  );

  /* ----- Rail ----- */

  const waiting = (
    <Card
      title="Waiting on you"
      headingLevel={2}
      size="sm"
      flush
      description={pending.length ? `${plural(pending.length, "agent action")} to approve` : undefined}
    >
      {pending.length ? (
        <ListView
          label="Agent actions waiting for your approval"
          size="sm"
          interaction="drill"
          truncate={phone ? "both" : "secondary"}
          items={pending.map((approval) => ({
            id: approval.id,
            primary: approval.title,
            secondary: `${approval.agent} · ${approval.requestedAt}`,
            badge: RISK_WORD[approval.risk],
            badgeTone: RISK_TONE[approval.risk],
            primaryAction: { id: "review", label: "Review", actionLabel: `Review ${approval.title}` },
          }))}
          onAction={(id) => openRow("approval", id)}
          onOpen={(id) => openRow("approval", id)}
        />
      ) : (
        <Empty kind="no-data" size="sm" icon={CircleCheck} title="Nothing waiting on you" description="Agents ask here before they move money or email a customer." />
      )}
    </Card>
  );

  const events: ActivityAgentEvent[] = activity.map((step) => ({
    id: step.id,
    at: step.at,
    actor: step.agent,
    sentence: step.sentence,
    meta: step.meta,
    reason: step.reason,
    state: step.state,
    note: step.note,
    undo: step.undoUntil === undefined ? undefined : { until: step.undoUntil, onUndo: () => act("undo", step.id) },
  }));

  const feed = (
    <Card title="Agent activity" headingLevel={2} size="sm">
      {events.length ? (
        <ActivityFeed variant="agent" title="Agent activity" events={events} />
      ) : (
        <Empty kind="no-data" size="sm" icon={Bot} title="No agent activity yet" description="Steps agents take on billing show here." />
      )}
    </Card>
  );

  const rail = (
    <aside className={styles.rail} aria-label="Agents">
      {waiting}
      {feed}
    </aside>
  );

  /* ----- Drawer ----- */

  const openItem = open?.kind === "attention" ? attention.find((item) => item.id === open.id) : undefined;
  const openApproval = open?.kind === "approval" ? approvals.find((item) => item.id === open.id) : undefined;

  let drawerTitle = "";
  let drawerEyebrow: string | undefined;
  let drawerBody = null;
  let drawerFooter = null;
  if (openItem) {
    const severity = SEVERITY[openItem.severity];
    drawerTitle = openItem.title;
    drawerEyebrow = KIND[openItem.kind].noun;
    drawerBody = (
      <div className={styles.drawerBody}>
        <div className={styles.badges}>
          <Badge tone={severity.tone} size="sm">{severity.label}</Badge>
          {affected.has(openItem.id) ? (
            <Badge tone="danger" icon={CircleX} size="sm">Run failed</Badge>
          ) : null}
        </div>
        <p className={styles.detail}>{openItem.detail}</p>
        <ListView
          label={`${openItem.title} details`}
          size="xs"
          items={[
            { id: "amount", primary: openItem.kind === "failed-run" ? "At risk" : openItem.kind === "dispute" ? "Disputed" : "Overdue", value: money.format(openItem.amount) },
            ...(openItem.facts ?? []).map((fact, index) => ({ id: `fact-${index}`, primary: fact.label, value: fact.value })),
          ]}
        />
        {openItem.steps?.length ? (
          <AgentTrail
            title={`${openItem.runId ?? openItem.title} steps`}
            steps={openItem.steps.map((step) => ({ id: step.id, label: step.label, status: step.status, duration: step.duration, sublabel: step.sublabel }))}
          />
        ) : null}
      </div>
    );
    const secondary =
      openItem.kind === "failed-run" ? (
        <Button appearance="outline" mode="neutral" iconStart={ExternalLink} onClick={() => go("run", { runId: openItem.runId })}>
          Open run
        </Button>
      ) : (
        <Button appearance="outline" mode="neutral" iconStart={ExternalLink} onClick={() => go("customer", { customerId: openItem.customerId })}>
          Open customer
        </Button>
      );
    const next =
      openItem.kind === "failed-run"
        ? { action: "retry-run" as const, label: "Retry run", icon: RotateCw, toast: `Retrying ${openItem.runId ?? "the run"}` }
        : openItem.kind === "dispute"
          ? { action: "respond-dispute" as const, label: "Respond", icon: Send, toast: `Reply started for ${openItem.title}` }
          : { action: "send-reminder" as const, label: "Send reminder", icon: Send, toast: `Reminder sent to ${openItem.title}` };
    drawerFooter = (
      <>
        {secondary}
        <Button
          appearance="solid"
          mode="primary"
          iconStart={next.icon}
          onClick={() => {
            setOpen(null);
            act(next.action, openItem.id, next.toast);
          }}
        >
          {next.label}
        </Button>
      </>
    );
  } else if (openApproval) {
    const status = statusOf(openApproval.id, openApproval.status);
    drawerTitle = openApproval.agent;
    drawerEyebrow = "Waiting on you";
    drawerBody = (
      <ApprovalCard
        title={openApproval.title}
        description={openApproval.description}
        risk={openApproval.risk}
        action={openApproval.action}
        facts={openApproval.facts}
        status={status}
        resolvedBy={status === "pending" ? undefined : "you"}
        resolvedAt={status === "pending" ? undefined : "just now"}
        onApprove={() => decide(openApproval.id, "approved")}
        onDeny={() => decide(openApproval.id, "denied")}
      />
    );
  }

  /* ----- Page ----- */

  let body;
  if (error) {
    body = <LoadError size="lg" message={error.title} reference={error.reference} onRetry={onRetry} />;
  } else if (loading) {
    body = (
      <>
        <div className="layout-metrics">
          {[0, 1, 2, 3].map((key) => (
            <Skeleton key={key} layout="card" lines={2} label={key === 0 ? "Loading key figures" : undefined} />
          ))}
        </div>
        <div className={cx("layout-split--primary", styles.split)}>
          <div className={styles.column}>
            <Skeleton layout="list" lines={6} label="Loading what needs attention" />
            <Skeleton layout="card" lines={4} label="Loading the chart" />
          </div>
          <div className={styles.rail}>
            <Skeleton layout="list" lines={4} label="Loading approvals" />
            <Skeleton layout="list" lines={4} label="Loading agent activity" />
          </div>
        </div>
      </>
    );
  } else {
    body = (
      <>
        {incidentAlert}
        {kpis}
        <div className={cx("layout-split--primary", styles.split)}>
          <div className={styles.column}>
            {needsAttention}
            {cash}
          </div>
          {rail}
        </div>
      </>
    );
  }

  const navGroups = withBadge(NAV, "invoices", overdueAccounts.length ? String(overdueAccounts.length) : undefined);

  return (
    <div
      ref={ref}
      {...nisthaAttr("billing-ops-command-center")}
      className={cx("layout-shell layout-shell--inset layout-shell--viewport", styles.shell, className)}
    >
      <div className={cx("layout-app", narrow && styles.appNarrow)}>
        {narrow ? null : (
          <AppNav label="App" workspace={workspace} groups={navGroups} active="overview" onNavigate={(id) => go(id as BillingOpsDestination)} user={user} />
        )}
        <main className={cx("layout-canvas layout-canvas--sticky-header", styles.page)} aria-label="Billing operations" aria-busy={loading || undefined}>
          {header}
          <div className={cx("layout-content", styles.body)}>{body}</div>
        </main>
      </div>
      {narrow ? (
        <Drawer open={navOpen} onClose={() => setNavOpen(false)} side="left" size="sm" title={workspace.name} eyebrow="App">
          <AppNav label="App" workspace={workspace} groups={navGroups} active="overview" onNavigate={(id) => go(id as BillingOpsDestination)} user={user} inDrawer />
        </Drawer>
      ) : null}
      <Drawer
        open={Boolean(openItem || openApproval)}
        onClose={() => setOpen(null)}
        side="right"
        size="md"
        fullScreenBelow="sm"
        title={drawerTitle || "Details"}
        eyebrow={drawerEyebrow}
        footer={drawerFooter ?? undefined}
      >
        {drawerBody ?? <span />}
      </Drawer>
      <Toast
        key={note?.key}
        open={note !== null}
        onClose={() => setNote(null)}
        title={note?.title ?? ""}
        description={note?.description}
        status={note?.status ?? "success"}
        size="sm"
      />
    </div>
  );
}
