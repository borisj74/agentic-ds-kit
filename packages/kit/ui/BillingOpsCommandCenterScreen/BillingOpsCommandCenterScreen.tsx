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
  Wallet,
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
import type { ScorecardProps } from "../Scorecard/Scorecard.types";
import { SegmentedControl } from "../SegmentedControl";
import { Skeleton } from "../Skeleton";
import { Toast } from "../Toast";
import { AgentStatusMark } from "../shared/agentStatus";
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
  BillingOpsApproval,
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
const RISK_NOTE_TONE = { low: "neutral", medium: "warning", high: "danger" } as const;

/* The KPIs in Paper order, each with its tinted icon. Unknown ids keep their place after these. */
const KPI_ORDER = ["overdue", "billed", "collected", "failed"];
const KPI_ICON: Record<string, KitIcon> = { overdue: Clock, billed: FileText, collected: Wallet, failed: CreditCard };

type QueueFilter = "all" | "ready";
/* Rows of approvals with no queue row to sit under: ids carry this prefix in the queue ListView. */
const ASK_PREFIX = "ask:";

const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
/* Short US dollars for the chart's source line and gap callout ("$1.24M", "$190K", "$8.6K"). Built by hand, not with
   Intl compact notation, so the line reads the same on every Node and browser ICU version. */
function shortMoney(value: number): string {
  const sign = value < 0 ? "−" : "";
  const abs = Math.abs(value);
  const trim = (text: string) => (text.includes(".") ? text.replace(/\.?0+$/, "") : text);
  if (abs >= 1e6) return `${sign}$${trim((abs / 1e6).toFixed(2))}M`;
  if (abs >= 1e3) return `${sign}$${trim((abs / 1e3).toFixed(abs >= 1e5 ? 0 : 1))}K`;
  return `${sign}${money.format(abs)}`;
}

function initialsOf(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? "")
    .join("");
}

/* "Since 06:00 · 4 today, 1 last night": the newest day's count from the top of its first hour, then the
   steps before it (after 18:00 the day before reads "last night"). */
function activitySummary(activity: { at: number | string }[]): string | undefined {
  const times = activity.map((step) => new Date(step.at)).filter((date) => !Number.isNaN(date.getTime()));
  if (!times.length) return undefined;
  const newest = new Date(Math.max(...times.map((date) => date.getTime())));
  const sameDay = (date: Date) => date.toDateString() === newest.toDateString();
  const today = times.filter(sameDay);
  const earlier = times.filter((date) => !sameDay(date));
  const first = new Date(Math.min(...today.map((date) => date.getTime())));
  const since = `Since ${String(first.getHours()).padStart(2, "0")}:00`;
  const startOfDay = new Date(newest);
  startOfDay.setHours(0, 0, 0, 0);
  const lastNight = earlier.length > 0 && earlier.every((date) => startOfDay.getTime() - date.getTime() <= 6 * 3600 * 1000);
  const tail = earlier.length ? `, ${earlier.length} ${lastNight ? "last night" : "earlier"}` : "";
  return `${since} · ${today.length} today${tail}`;
}

function plural(count: number, word: string): string {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

type Open = { kind: "attention" | "approval"; id: string } | null;
type Note = { key: number; title: string; description?: string; status: "success" | "info" } | null;

/**
 * Screen: the morning page of a billing operations lead. The shared Northwind app nav (Overview
 * active; in a Drawer below --grid-breakpoint-md), a PageHeader with a Today / 7d / 30d range and the
 * one solid primary (Retry failed runs while any run failed, New invoice otherwise), a danger Alert
 * when a payment run failed, four equal Scorecards (Overdue, Billed, Collected, Failed payments), then
 * one queue of what needs a person (failed runs, disputes and overdue accounts with a severity Badge and
 * group totals, filtered All or Agent ready) with each agent proposal under its row: a failed run's
 * ApprovalCard in place, the others as one-line strips with Review. Beside it, a rail with the Billed
 * against Collected LineChart and the agents' activity. A row opens a Drawer with the run, the account
 * or the ApprovalCard and its next actions. The rail moves under the queue below --grid-breakpoint-lg.
 * Renders its own `<main>`; loading, all clear and error are built in.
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
  const [filter, setFilter] = useState<QueueFilter>("all");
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
      <div className={styles.pageHeaderSlot}>
        <PageHeader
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
      </div>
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

  /* Four equal Scorecards (Overdue, Billed, Collected, Failed payments), each with a tinted icon, the delta
     as a badge and a trend-toned area sparkline with its last point marked. Overdue adds how late the oldest
     overdue account is. On a phone the strip goes two by two and the hints drop. During an incident Failed
     payments carries a danger Run failed Badge (wider than a phone). */
  const oldestLate = overdueAccounts.find((item) => item.meta)?.meta;
  const rank = (id: string) => (KPI_ORDER.includes(id) ? KPI_ORDER.indexOf(id) : KPI_ORDER.length);
  const orderedMetrics = [...metrics].sort((a, b) => rank(a.id) - rank(b.id));

  const scorecard = (metric: (typeof metrics)[number]): ScorecardProps => {
    const hint = metric.id === "overdue" ? [metric.hint, oldestLate ? `oldest ${oldestLate}` : undefined].filter(Boolean).join(" · ") : metric.hint;
    return {
      label: metric.label,
      value: metric.value,
      delta: metric.delta,
      trend: metric.trend,
      goodWhen: metric.goodWhen,
      deltaAppearance: "badge",
      hint: phone ? undefined : hint || undefined,
      icon: KPI_ICON[metric.id],
      iconAppearance: "tinted",
      sparkline: metric.sparkline,
      sparklineVariant: "area",
      sparklineTone: "trend",
      sparklineMarker: true,
      size: phone ? "sm" : "md",
      /* On a phone the card is too narrow for the icon, the label and a Badge; the incident Alert says it there. */
      ...(incident && metric.id === "failed" && !phone ? { badge: "Run failed", badgeTone: "danger" as const } : {}),
    };
  };

  const kpis = <Scoreboard aria-label="Key figures" items={orderedMetrics.map(scorecard)} />;

  /* ----- Queue ----- */

  /* One queue of what needs a person. Each pending agent proposal sits under its row (attentionId): a failed
     run's opens in place as an ApprovalCard; the others are one-line strips whose Review opens the
     ApprovalCard in the Drawer. Proposals with no row go in a Waiting on you group at the end. */
  const proposalFor = new Map<string, BillingOpsApproval>();
  for (const approval of pending) {
    if (approval.attentionId && attention.some((item) => item.id === approval.attentionId) && !proposalFor.has(approval.attentionId)) {
      proposalFor.set(approval.attentionId, approval);
    }
  }
  const unlinked = pending.filter((approval) => !approval.attentionId || proposalFor.get(approval.attentionId) !== approval);
  const readyCount = proposalFor.size + unlinked.length;
  const queueFilter: QueueFilter = readyCount ? filter : "all";
  const shownAttention = queueFilter === "ready" ? attention.filter((item) => proposalFor.has(item.id)) : attention;
  const atRisk = attention.reduce((sum, item) => sum + item.amount, 0);

  const inGroup = (groupId: string) => (item: BillingOpsAttentionItem) =>
    groupId === "affected" ? affected.has(item.id) : item.kind === groupId && !affected.has(item.id);

  const attentionGroups = [
    ...(incident && affected.size ? [{ id: "affected", label: `Affected by ${attention.find((item) => item.id === incident.runId)?.runId ?? "the failed run"}` }] : []),
    ...(Object.keys(KIND) as BillingOpsAttentionKind[]).map((kind) => ({ id: kind, label: KIND[kind].group })),
  ]
    .map((group) => ({ ...group, rows: shownAttention.filter(inGroup(group.id)) }))
    .filter((group) => group.rows.length)
    .map(({ rows, ...group }) => ({ ...group, rows, total: money.format(rows.reduce((sum, item) => sum + item.amount, 0)) }));

  const proposalDetail = (item: BillingOpsAttentionItem, approval: BillingOpsApproval) =>
    item.kind === "failed-run" ? (
      <ApprovalCard
        eyebrow={
          <>
            <AgentStatusMark status="needs-you" />
            <span>{`${approval.agent} · ${approval.requestedAt}`}</span>
          </>
        }
        title={approval.title}
        description={approval.description}
        risk={approval.risk}
        action={approval.action}
        facts={approval.facts}
        approveAppearance="outline"
        onApprove={() => decide(approval.id, "approved")}
        onDeny={() => decide(approval.id, "denied")}
      />
    ) : (
      /* On a phone the strip is a drill row (the row opens the ApprovalCard in the Drawer) with the risk as a
         toned note in words, so the ask keeps the row's width; wider, it is a row with a risk Badge and Review. */
      <ListView
        label={`${approval.agent} proposal for ${item.title}`}
        size="xs"
        truncate={phone ? "none" : "both"}
        interaction={phone ? "drill" : "none"}
        onOpen={(id) => openRow("approval", id)}
        items={[
          {
            id: approval.id,
            primary: `${approval.agent} asks: ${approval.title}`,
            secondary: approval.requestedAt,
            initials: initialsOf(approval.agent),
            name: approval.agent,
            ...(phone
              ? { note: RISK_WORD[approval.risk], noteTone: RISK_NOTE_TONE[approval.risk] }
              : {
                  badge: RISK_WORD[approval.risk],
                  badgeTone: RISK_TONE[approval.risk],
                  primaryAction: { id: "review", label: "Review", actionLabel: `Review ${approval.title}` },
                }),
          },
        ]}
        onAction={(id) => openRow("approval", id)}
      />
    );

  const attentionRow = (item: BillingOpsAttentionItem, group: string): ListViewItem => {
    const hit = affected.has(item.id);
    const severity = SEVERITY[item.severity];
    const proposal = proposalFor.get(item.id);
    return {
      id: item.id,
      group,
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
      detail: proposal ? proposalDetail(item, proposal) : undefined,
    };
  };

  const askRow = (approval: BillingOpsApproval): ListViewItem => ({
    id: `${ASK_PREFIX}${approval.id}`,
    group: "asks",
    primary: approval.title,
    secondary: `${approval.agent} · ${approval.requestedAt}`,
    icon: Bot,
    badge: RISK_WORD[approval.risk],
    badgeTone: RISK_TONE[approval.risk],
    primaryAction: { id: "review", label: "Review", actionLabel: `Review ${approval.title}` },
  });

  const queueItems = [
    ...attentionGroups.flatMap((group) => group.rows.map((item) => attentionRow(item, group.id))),
    ...unlinked.map(askRow),
  ];
  const queueGroups = [
    ...attentionGroups.map(({ id, label, total }) => ({ id, label, total })),
    ...(unlinked.length ? [{ id: "asks", label: "Waiting on you" }] : []),
  ];

  function openQueueRow(id: string) {
    if (id.startsWith(ASK_PREFIX)) openRow("approval", id.slice(ASK_PREFIX.length));
    else openRow("attention", id);
  }

  const queue = (
    <Card
      title={attention.length ? `${plural(attention.length, "item")} need a person` : "Needs attention"}
      description={
        attention.length
          ? [`${money.format(atRisk)} at risk`, readyCount ? `agents have a fix ready for ${readyCount}` : undefined].filter(Boolean).join(" · ")
          : undefined
      }
      headingLevel={2}
      size={phone ? "sm" : "md"}
      flush
    >
      {attention.length && readyCount ? (
        <div className={styles.filter}>
          <SegmentedControl
            ariaLabel="Show"
            size="sm"
            fullWidth={phone}
            items={[
              { value: "all", label: `All ${attention.length}` },
              { value: "ready", label: `Agent ready ${readyCount}` },
            ]}
            value={queueFilter}
            onChange={(value) => setFilter(value as QueueFilter)}
          />
        </div>
      ) : null}
      <ListView
        label="Needs a person, by kind"
        size="sm"
        interaction="drill"
        truncate="secondary"
        groups={queueGroups}
        items={queueItems}
        expanded={[...proposalFor.keys()]}
        onOpen={openQueueRow}
        onAction={(id) => openQueueRow(id)}
        empty={{ title: "All clear today", description: "No failed runs, disputes or big overdue accounts.", icon: CircleCheck }}
      />
    </Card>
  );

  /* ----- Chart ----- */

  const lastBilled = chart.billed[chart.billed.length - 1] ?? 0;
  const lastCollected = chart.collected[chart.collected.length - 1] ?? 0;
  const gap = Math.max(0, lastBilled - lastCollected);
  const rangeWords = RANGES.find((item) => item.value === range)?.subtitle.toLowerCase();
  const biggestRun = [...failedRuns].sort((a, b) => b.amount - a.amount)[0];
  const runShare = biggestRun && gap ? (biggestRun.amount >= gap ? "close the gap" : biggestRun.amount * 2 >= gap ? "close most of it" : "close part of it") : undefined;
  const metricValue = (id: string) => metrics.find((metric) => metric.id === id)?.value;

  const cash = (
    <Card
      size="sm"
      source={[
        `Billed ${metricValue("billed") ?? shortMoney(lastBilled)}`,
        `Collected ${metricValue("collected") ?? shortMoney(lastCollected)}`,
        `Gap ${shortMoney(gap)}`,
      ].join(" · ")}
    >
      <LineChart
        title={`Billed and collected · ${rangeWords}`}
        finding={chart.title}
        description={biggestRun && runShare ? `${biggestRun.runId ?? biggestRun.title} holds ${money.format(biggestRun.amount)} of charges that would ${runShare}.` : undefined}
        variant="line"
        labels={chart.labels}
        series={[
          { label: "Billed", data: chart.billed },
          { label: "Collected", data: chart.collected },
        ]}
        fillBetween={gap ? { upper: 0, lower: 1, label: "Not collected yet", tone: "caution", callout: { text: `−${shortMoney(gap)}` } } : undefined}
        height={phone ? 160 : 200}
        includeZero
      />
    </Card>
  );

  /* ----- Rail ----- */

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
    <Card title="Agent activity" description={activitySummary(activity)} headingLevel={2} size="sm">
      {events.length ? (
        <ActivityFeed variant="agent" title="Agent activity" events={events} />
      ) : (
        <Empty kind="no-data" size="sm" icon={Bot} title="No agent activity yet" description="Steps agents take on billing show here." />
      )}
    </Card>
  );

  const rail = (
    <aside className={styles.rail} aria-label="Cash and agent activity">
      {cash}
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
    drawerEyebrow = "Needs you";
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
            <Skeleton layout="list" lines={8} label="Loading what needs a person" />
          </div>
          <div className={styles.rail}>
            <Skeleton layout="card" lines={4} label="Loading the chart" />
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
          <div className={styles.column}>{queue}</div>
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
