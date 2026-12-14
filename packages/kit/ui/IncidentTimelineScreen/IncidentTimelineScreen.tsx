"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import {
  Bot,
  CircleCheck,
  ClipboardCheck,
  CreditCard,
  ExternalLink,
  FileText,
  Flame,
  LayoutGrid,
  ListTodo,
  Menu,
  Search,
  Share2,
  ShieldCheck,
  Users,
} from "lucide-react";
import { ActivityFeed } from "../ActivityFeed";
import type { ActivityAgentItem } from "../ActivityFeed/ActivityFeed.types";
import { Alert } from "../Alert";
import { ApprovalCard } from "../ApprovalCard";
import { Avatar } from "../Avatar";
import { Badge } from "../Badge";
import { BlurCrossfade } from "../BlurCrossfade";
import type { BadgeTone } from "../Badge/Badge.types";
import { Button } from "../Button";
import type { KitIcon } from "../Button/lucideName";
import { Card } from "../Card";
import { CodeSnippet } from "../CodeSnippet";
import { CommentThread } from "../CommentThread";
import type { ThreadComment } from "../CommentThread/CommentThread.types";
import { Drawer } from "../Drawer";
import { Empty } from "../Empty";
import { IconButton } from "../IconButton";
import { ListView } from "../ListView";
import { LoadError } from "../LoadError";
import { PageHeader } from "../PageHeader";
import { Progress } from "../Progress";
import { Scoreboard } from "../Scoreboard";
import { Section } from "../Section";
import { SegmentedControl } from "../SegmentedControl";
import { Skeleton } from "../Skeleton";
import { Tabs } from "../Tabs";
import { Toast } from "../Toast";
import { ToolCallCard } from "../ToolCallCard";
import { AppNav, type AppNavGroup } from "../shared/appNav";
import { cx } from "../shared/cx";
import { nisthaAttr } from "../shared/inspect";
import { SAMPLE_INCIDENT, SAMPLE_INCIDENT_USER, SAMPLE_INCIDENT_WORKSPACE } from "./incidentTimeline.sample";
import type {
  IncidentAction,
  IncidentAffectedStatus,
  IncidentDestination,
  IncidentEvent,
  IncidentOpenKind,
  IncidentProposalStatus,
  IncidentSeverity,
  IncidentStatus,
  IncidentTimelineScreenProps,
} from "./IncidentTimelineScreen.types";
import styles from "./IncidentTimelineScreen.module.css";

export type {
  IncidentAction,
  IncidentAffected,
  IncidentAffectedStatus,
  IncidentDestination,
  IncidentEvent,
  IncidentEventDetail,
  IncidentInfo,
  IncidentMetric,
  IncidentOpenKind,
  IncidentPerson,
  IncidentPostmortem,
  IncidentProposal,
  IncidentProposalStatus,
  IncidentSeverity,
  IncidentStatus,
  IncidentTask,
  IncidentTimelineScreenProps,
  IncidentToolCall,
  IncidentUser,
  IncidentWorkspace,
} from "./IncidentTimelineScreen.types";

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

const SEVERITY: Record<IncidentSeverity, { label: string; tone: BadgeTone; appearance: "solid" | "soft" }> = {
  sev1: { label: "SEV-1", tone: "danger", appearance: "solid" },
  sev2: { label: "SEV-2", tone: "warning", appearance: "soft" },
  sev3: { label: "SEV-3", tone: "neutral", appearance: "soft" },
};

const STATUS: Record<IncidentStatus, { label: string; tone: BadgeTone; icon: KitIcon }> = {
  investigating: { label: "Investigating", tone: "warning", icon: Search },
  mitigated: { label: "Mitigated", tone: "info", icon: ShieldCheck },
  resolved: { label: "Resolved", tone: "success", icon: CircleCheck },
};

const PHASE = {
  detected: { label: "Detected", tone: "danger" },
  mitigated: { label: "Mitigated", tone: "warning" },
  resolved: { label: "Resolved", tone: "success" },
} as const;

/* The Affected tab groups its rows by status, in this order; the group label says the status once. */
const AFFECTED: Record<IncidentAffectedStatus, { label: string; tone: BadgeTone }> = {
  "not-sent": { label: "Not sent", tone: "danger" },
  retrying: { label: "Retrying", tone: "warning" },
  recovered: { label: "Recovered", tone: "success" },
  declined: { label: "Declined", tone: "neutral" },
};
const AFFECTED_ORDER: IncidentAffectedStatus[] = ["not-sent", "retrying", "recovered", "declined"];

/* The timeline's actor filter: a closed set, counted from event.actor.kind. */
type ActorFilter = "all" | "agent" | "person" | "system";
const ACTOR_FILTER: { value: ActorFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "agent", label: "Agent" },
  { value: "person", label: "People" },
  { value: "system", label: "System" },
];

/* Who, in the open event: an agent says whether a person approved the step, read from its meta line. */
function whoLabel(event: IncidentEvent) {
  if (event.actor.kind !== "agent") return event.actor.name;
  const approved = event.meta.split(" · ").find((part) => part.startsWith("Approved by "));
  return approved ? `${event.actor.name}, approved by ${approved.slice("Approved by ".length)}` : `${event.actor.name}, on its own`;
}

const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

function timeOf(value: number | string): number {
  return typeof value === "number" ? value : Date.parse(value);
}

function clockLabel(value: number | string): string {
  return new Date(timeOf(value)).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}

/** "44m", "1h 38m", "3h 06m". */
function duration(ms: number): string {
  const minutes = Math.max(0, Math.floor(ms / 60_000));
  const hours = Math.floor(minutes / 60);
  return hours ? `${hours}h ${String(minutes % 60).padStart(2, "0")}m` : `${minutes}m`;
}

function plural(count: number, word: string): string {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

/** "Logs · 3 of 1,204" when the total is known, else "Logs · 3 lines". */
function logsTitle(logs: string, total?: number): string {
  const lines = logs.split("\n").length;
  return total ? `Logs · ${lines} of ${total.toLocaleString("en-US")}` : `Logs · ${plural(lines, "line")}`;
}

type Open = { kind: IncidentOpenKind; id: string } | null;
type Note = { key: number; title: string; description?: string; status: "success" | "info" } | null;

/**
 * Screen: the war room for a live billing incident. The shared Northwind app nav (Overview active; in a
 * Drawer below --grid-breakpoint-md), a PageHeader with the severity, status, duration and owner and the
 * one solid primary that moves the incident on (Mark mitigated, Resolve incident, Share postmortem, or
 * Review proposal while an agent waits). Then the impact strip and the timeline as the hero: every
 * system event, agent action, person's action and comment on one rail, newest first, split by the
 * Detected, Mitigated and Resolved markers, with an actor filter above it. Beside it a rail with
 * Affected, Actions and Notes tabs. An event opens in place on the timeline with who, when, phase, the
 * tool call, logs and payload; the proposal row opens in place with Review proposal, which opens the
 * kit ApprovalCard in a Drawer. A resolved incident shows the postmortem on top. Renders its own
 * `<main>`; loading and error are built in.
 */
export function IncidentTimelineScreen({
  incident: incidentProp,
  metrics = SAMPLE_INCIDENT.metrics,
  events = SAMPLE_INCIDENT.events,
  proposal = SAMPLE_INCIDENT.proposal,
  affected = SAMPLE_INCIDENT.affected,
  affectedTotal,
  affectedTotals,
  tasks = SAMPLE_INCIDENT.tasks,
  comments = SAMPLE_INCIDENT.comments,
  members = SAMPLE_INCIDENT.members,
  currentUserId = SAMPLE_INCIDENT.currentUserId,
  postmortem = null,
  now: nowProp,
  onStatusChange,
  onApprove,
  onDeny,
  onOpen,
  onAction,
  onComment,
  onNavigate,
  workspace = SAMPLE_INCIDENT_WORKSPACE,
  user = SAMPLE_INCIDENT_USER,
  loading = false,
  error = null,
  onRetry,
  className,
  ref,
}: IncidentTimelineScreenProps) {
  const incident = incidentProp ?? SAMPLE_INCIDENT.incident;
  const narrow = useBelow("--grid-breakpoint-md", "64rem");
  const phone = useBelow("--grid-breakpoint-sm", "40rem");
  const [navOpen, setNavOpen] = useState(false);
  const [open, setOpen] = useState<Open>(null);
  const [note, setNote] = useState<Note>(null);
  const [moved, setMoved] = useState<{ status: IncidentStatus; mitigatedAt?: number; resolvedAt?: number } | null>(null);
  const [decision, setDecision] = useState<IncidentProposalStatus | null>(null);
  const [doneTasks, setDoneTasks] = useState<Record<string, boolean>>({});
  const [added, setAdded] = useState<ThreadComment[]>([]);
  const [draft, setDraft] = useState("");
  const [tab, setTab] = useState("affected");
  const [actor, setActor] = useState<ActorFilter>("all");
  const [openEventId, setOpenEventId] = useState<string | null>(null);

  /* The clock: `now` (or the sample's own time) at first render, then on by real time, once a minute. */
  const [mountedAt] = useState(() => Date.now());
  const [since, setSince] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setSince(Date.now() - mountedAt), 30_000);
    return () => clearInterval(timer);
  }, [mountedAt]);
  const base = nowProp ?? (incidentProp ? mountedAt : SAMPLE_INCIDENT.now);
  const clock = base + since;

  const status = moved?.status ?? incident.status;
  const mitigatedAt = incident.mitigatedAt ?? moved?.mitigatedAt;
  const resolvedAt = incident.resolvedAt ?? moved?.resolvedAt;
  const proposalStatus = decision ?? proposal?.status ?? "pending";
  const waiting = Boolean(proposal) && proposalStatus === "pending" && status === "investigating";
  const blocked = loading || Boolean(error);
  const taskDone = (id: string, given?: boolean) => doneTasks[id] ?? given ?? false;
  const openTasks = tasks.filter((task) => !taskDone(task.id, task.done)).length;
  const thread = [...comments, ...added];

  function go(destination: IncidentDestination, detail?: { runId?: string }) {
    setNavOpen(false);
    setOpen(null);
    onNavigate?.(destination, detail);
  }

  function openRow(kind: IncidentOpenKind, id: string) {
    setOpen({ kind, id });
    onOpen?.(kind, id);
  }

  /* Each note gets a new key, so the same words announce again. */
  function say(next: Omit<NonNullable<Note>, "key">) {
    setNote((current) => ({ ...next, key: (current?.key ?? 0) + 1 }));
  }

  function moveTo(next: IncidentStatus, action: IncidentAction) {
    setMoved((current) => ({
      ...current,
      status: next,
      ...(next === "mitigated" && !mitigatedAt ? { mitigatedAt: clock } : {}),
      ...(next === "resolved" ? { mitigatedAt: mitigatedAt ? undefined : clock, resolvedAt: resolvedAt ? undefined : clock } : {}),
    }));
    onStatusChange?.(next);
    onAction?.(action);
    say({
      title: next === "mitigated" ? "Marked mitigated" : "Incident resolved",
      description: next === "mitigated" ? "The timeline has a Mitigated marker." : "Write up the postmortem while it is fresh.",
      status: "success",
    });
  }

  function decide(next: "approved" | "denied") {
    if (!proposal) return;
    setDecision(next);
    if (next === "approved") onApprove?.(proposal.id);
    else onDeny?.(proposal.id);
    say({
      title: next === "approved" ? "Retry approved" : "Proposal denied",
      description: next === "approved" ? `${proposal.agent} starts now.` : `${proposal.agent} will not run it.`,
      status: next === "approved" ? "success" : "info",
    });
  }

  function toggleTask(id: string, done: boolean) {
    const task = tasks.find((item) => item.id === id);
    setDoneTasks((current) => ({ ...current, [id]: done }));
    onAction?.(done ? "complete-task" : "reopen-task", id);
    say({ title: done ? "Task done" : "Task reopened", description: task?.title, status: done ? "success" : "info" });
  }

  function comment() {
    const body = draft.trim();
    if (!body) return;
    setAdded((current) => [
      ...current,
      { id: `local-${current.length + 1}`, author: { id: currentUserId ?? user.id ?? "you", name: user.name }, createdAt: `Now, ${clockLabel(clock)}`, body },
    ]);
    setDraft("");
    onComment?.(body);
  }

  /* ----- Header ----- */

  const severity = SEVERITY[incident.severity];
  const state = STATUS[status];
  const elapsed = resolvedAt ? `Resolved in ${duration(timeOf(resolvedAt) - timeOf(incident.startedAt))}` : `Open ${duration(clock - timeOf(incident.startedAt))}`;

  /* Exactly one solid primary, and it moves the incident on. */
  const primary = waiting ? (
    <Button appearance="solid" mode="primary" iconStart={ClipboardCheck} disabled={blocked} onClick={() => proposal && openRow("proposal", proposal.id)}>
      Review proposal
    </Button>
  ) : status === "investigating" ? (
    <Button appearance="solid" mode="primary" iconStart={ShieldCheck} disabled={blocked} onClick={() => moveTo("mitigated", "mark-mitigated")}>
      Mark mitigated
    </Button>
  ) : status === "mitigated" ? (
    <Button appearance="solid" mode="primary" iconStart={CircleCheck} disabled={blocked} onClick={() => moveTo("resolved", "resolve")}>
      Resolve incident
    </Button>
  ) : (
    <Button
      appearance="solid"
      mode="primary"
      iconStart={Share2}
      disabled={blocked}
      onClick={() => {
        onAction?.("share-postmortem");
        say({ title: "Postmortem shared", description: "Everyone on the incident has the link.", status: "success" });
      }}
    >
      Share postmortem
    </Button>
  );

  const subtitle = (
    <span className={styles.meta}>
      <Badge size="sm" appearance={severity.appearance} tone={severity.tone} icon={Flame}>
        {severity.label}
      </Badge>
      {/* The status flip (Investigating, Mitigated, Resolved) crossfades instead of swapping. */}
      <BlurCrossfade duration="normal" contentKey={status}>
        <Badge size="sm" tone={state.tone} icon={state.icon}>
          {state.label}
        </Badge>
      </BlurCrossfade>
      <span className={styles.metaText}>
        <span className={styles.mono}>{elapsed}</span>
        <span aria-hidden="true"> · </span>
        started <time dateTime={new Date(timeOf(incident.startedAt)).toISOString()}>{clockLabel(incident.startedAt)}</time>
      </span>
      <span className={styles.owner}>
        <span className={styles.muted}>Owner</span>
        <Avatar name={incident.owner.name} initials={incident.owner.initials} src={incident.owner.src} size="sm" />
        {incident.owner.name}
      </span>
    </span>
  );

  const header = (
    <div className="layout-header">
      <PageHeader
        title={incident.title}
        subtitle={subtitle}
        breadcrumbs={[
          { label: "Billing operations", onClick: () => go("billing-ops") },
          { label: `${incident.runId} incident` },
        ]}
        overflowActions={[{ id: "open-run", label: "Open run", icon: ExternalLink, onSelect: () => go("run", { runId: incident.runId }), disabled: blocked }]}
        actions={
          <>
            {narrow ? (
              <IconButton icon={Menu} ariaLabel="Menu" appearance="ghost" mode="neutral" aria-expanded={navOpen} onClick={() => setNavOpen(true)} />
            ) : null}
            {primary}
          </>
        }
      />
    </div>
  );

  /* ----- Proposal alert, postmortem, impact ----- */

  const proposalAlert =
    waiting && proposal ? (
      <Alert
        variant="warning"
        placement="page"
        eyebrow="Waiting on you"
        title={`${proposal.agent} asks: ${proposal.title}`}
        action={{ label: "Review", appearance: "outline", onClick: () => openRow("proposal", proposal.id) }}
      >
        {proposal.description}
      </Alert>
    ) : null;

  const postmortemCard =
    status === "resolved" ? (
      <Card
        title="Postmortem"
        headingLevel={2}
        icon={FileText}
        eyebrow="Summary"
        meta={resolvedAt ? `Resolved ${clockLabel(resolvedAt)}` : undefined}
        description={postmortem?.summary}
        size={phone ? "sm" : "md"}
      >
        {postmortem ? (
          <ListView
            label="Postmortem"
            size="xs"
            items={[
              { id: "cause", primary: "Cause", secondary: postmortem.cause },
              { id: "impact", primary: "Impact", secondary: postmortem.impact },
              { id: "fix", primary: "Fix", secondary: postmortem.fix },
              { id: "follow-ups", primary: "Follow-ups", secondary: openTasks ? `${plural(openTasks, "open task")} in Actions` : "All done" },
            ]}
          />
        ) : (
          <Empty kind="no-data" size="sm" icon={FileText} title="No postmortem yet" description="Cause, impact and fix go here once someone writes them up." />
        )}
      </Card>
    ) : null;

  /* The divided strip sits in one frame: a titleless, flush Card (no body padding), as on the Paper board. */
  const impact = (
    <Card flush>
      <Scoreboard
        aria-label="Impact"
        appearance="divided"
        items={metrics.map((metric) => ({
          label: metric.label,
          value: metric.value,
          hint: metric.hint,
          delta: metric.delta,
          trend: metric.trend,
          goodWhen: metric.goodWhen,
          meter: metric.meter,
          size: phone ? "sm" : "md",
        }))}
      />
    </Card>
  );

  /* ----- Event detail, opened in place on the timeline ----- */

  /* Where the incident stood when the event happened, in the status words. */
  const phaseAt = (time: number) =>
    resolvedAt && time >= timeOf(resolvedAt) ? STATUS.resolved.label : mitigatedAt && time >= timeOf(mitigatedAt) ? STATUS.mitigated.label : STATUS.investigating.label;

  function eventDetail(event: IncidentEvent) {
    /* The proposal opens the ApprovalCard in the Drawer, where Approve is the one solid primary. */
    if (event.proposalId && proposal && event.proposalId === proposal.id) {
      return (
        <div className={styles.eventDetail}>
          {proposal.description ? <p className={styles.detail}>{proposal.description}</p> : null}
          <div>
            <Button size="sm" appearance="outline" mode="neutral" iconStart={phone ? undefined : ClipboardCheck} onClick={() => openRow("proposal", proposal.id)}>
              Review proposal
            </Button>
          </div>
        </div>
      );
    }
    const detail = event.detail;
    const at = timeOf(event.at);
    return (
      <div className={styles.eventDetail}>
        <dl className={styles.facts}>
          <div className={styles.fact}>
            <dt>Who</dt>
            <dd>{whoLabel(event)}</dd>
          </div>
          <div className={styles.fact}>
            <dt>When</dt>
            <dd className={styles.factMono}>{`${clockLabel(at)} · +${duration(at - timeOf(incident.startedAt))}`}</dd>
          </div>
          <div className={styles.fact}>
            <dt>Phase</dt>
            <dd>{phaseAt(at)}</dd>
          </div>
          {(detail?.facts ?? []).map((fact, index) => (
            <div key={`fact-${index}`} className={styles.fact}>
              <dt>{fact.label}</dt>
              <dd>{fact.value}</dd>
            </div>
          ))}
        </dl>
        {detail?.toolCall ? (
          <ToolCallCard
            name={detail.toolCall.name}
            summary={detail.toolCall.summary}
            status={detail.toolCall.status}
            duration={detail.toolCall.duration}
            args={detail.toolCall.args}
            result={detail.toolCall.result}
            error={detail.toolCall.error}
            attempt={detail.toolCall.attempt}
            defaultExpanded
          />
        ) : null}
        {detail?.logs ? <CodeSnippet title={logsTitle(detail.logs, detail.logsTotal)} language="text" code={detail.logs} wrap /> : null}
        {detail?.payload ? <CodeSnippet title="Payload" language="json" code={detail.payload} wrap /> : null}
      </div>
    );
  }

  /* ----- Timeline ----- */

  const markers: ActivityAgentItem[] = [
    { id: "marker-detected", kind: "marker", at: incident.startedAt, label: PHASE.detected.label, tone: PHASE.detected.tone },
    ...(mitigatedAt ? [{ id: "marker-mitigated", kind: "marker" as const, at: mitigatedAt, label: PHASE.mitigated.label, tone: PHASE.mitigated.tone }] : []),
    ...(resolvedAt ? [{ id: "marker-resolved", kind: "marker" as const, at: resolvedAt, label: PHASE.resolved.label, tone: PHASE.resolved.tone }] : []),
  ];

  const actorCount = (value: ActorFilter) => (value === "all" ? events.length : events.filter((event) => event.actor.kind === value).length);
  /* The filter picks the steps; the phase markers always stay. */
  const shownEvents = actor === "all" ? events : events.filter((event) => event.actor.kind === actor);

  const steps: ActivityAgentItem[] = shownEvents.map((event) => ({
    id: event.id,
    at: event.at,
    actor: event.actor,
    sentence: event.sentence,
    meta: event.meta,
    reason:
      event.proposalId && proposal && event.proposalId === proposal.id && proposalStatus !== "pending"
        ? `${proposalStatus === "approved" ? "Approved" : "Denied"}${decision ? " by you" : ""}`
        : event.reason,
  }));

  /* One event opens in place at a time; its chevron closes it again. */
  function toggleEvent(id: string) {
    if (openEventId === id) {
      setOpenEventId(null);
      return;
    }
    setOpenEventId(id);
    onOpen?.("event", id);
  }

  const openEventItem = openEventId ? shownEvents.find((item) => item.id === openEventId) : undefined;

  function pickActor(value: string) {
    const next = ACTOR_FILTER.find((option) => option.value === value)?.value;
    if (!next) return;
    setActor(next);
    /* An open event the filter hides closes. */
    const opened = events.find((item) => item.id === openEventId);
    if (opened && next !== "all" && opened.actor.kind !== next) setOpenEventId(null);
  }

  /* A titleless Card frames a Section: the section title (18/24) and the actor filter share the header row. */
  const timeline = (
    <div className={styles.timeline}>
      <Card size={phone ? "sm" : "md"}>
        <Section
          title="Timeline"
          headingLevel={2}
          description={`${plural(events.length, "event")}, newest first`}
          actions={
            events.length ? (
              <SegmentedControl
                ariaLabel="Show events from"
                size="sm"
                value={actor}
                onChange={pickActor}
                items={ACTOR_FILTER.map((option) => ({ value: option.value, label: `${option.label} ${actorCount(option.value)}` }))}
              />
            ) : undefined
          }
        >
          {events.length ? (
            <ActivityFeed
              variant="agent"
              title="Incident timeline"
              events={[...steps, ...markers]}
              now={base}
              onOpen={toggleEvent}
              expanded={openEventItem ? { id: openEventItem.id, content: eventDetail(openEventItem) } : null}
            />
          ) : (
            <Empty kind="no-data" size="sm" icon={ListTodo} title="No events yet" description="System events, agent actions, people's actions and comments show here as they happen." />
          )}
        </Section>
      </Card>
    </div>
  );

  /* ----- Rail ----- */

  /* Grouped by status: the status is said once, in the group header, not on every row. */
  const byStatus = affectedTotals?.byStatus;
  const customersTotal = affectedTotal ?? (byStatus ? AFFECTED_ORDER.reduce((sum, key) => sum + byStatus[key], 0) : affected.length);
  const affectedGroups = AFFECTED_ORDER.filter((key) => affected.some((row) => row.status === key));
  const rowsIn = (key: IncidentAffectedStatus) => affected.filter((row) => row.status === key);
  const moreCustomers = Math.max(0, customersTotal - affected.length);
  const moreAmount = affectedTotals ? Math.max(0, affectedTotals.amount - affected.reduce((sum, row) => sum + row.amount, 0)) : null;
  /* "Largest 8 of 386": per status with the totals, else only when one status covers every row. */
  const groupLine = (key: IncidentAffectedStatus) =>
    byStatus
      ? `Largest ${rowsIn(key).length} of ${byStatus[key].toLocaleString("en-US")}`
      : affectedGroups.length === 1 && affectedTotal
        ? `Largest ${affected.length} of ${affectedTotal.toLocaleString("en-US")}`
        : undefined;

  const notSentTotal = byStatus ? byStatus["not-sent"] : null;
  const affectedTab = (
    <div className={styles.affected}>
      {byStatus ? (
        <div className={styles.statusSplit}>
          {/* The not-sent share of everyone the run billed; the line under it says every status in words. */}
          <Progress
            size="sm"
            tone="danger"
            value={customersTotal ? ((notSentTotal ?? 0) / customersTotal) * 100 : 0}
            ariaLabel={`Not sent: ${(notSentTotal ?? 0).toLocaleString("en-US")} of ${customersTotal.toLocaleString("en-US")}`}
          />
          <p className={styles.statusCounts}>
            {AFFECTED_ORDER.map((key, index) => (
              <span key={key} className={index === 0 ? styles.statusLead : undefined}>
                {`${byStatus[key].toLocaleString("en-US")} ${AFFECTED[key].label.toLowerCase()}`}
              </span>
            ))}
          </p>
        </div>
      ) : null}
      {affectedGroups.length ? (
        affectedGroups.map((key, index) => (
          <div key={key} className={styles.statusGroup}>
            {/* A screen-owned header above each status's list: the status as a Badge, how many it shows, and the column. */}
            <div className={styles.groupHead}>
              <div className={styles.groupLead}>
                <Badge size="sm" tone={AFFECTED[key].tone}>
                  {AFFECTED[key].label}
                </Badge>
                {groupLine(key) ? <span className={styles.quiet}>{groupLine(key)}</span> : null}
              </div>
              {index === 0 ? <span className={styles.quiet}>Amount</span> : null}
            </div>
            <ListView
              label={`${AFFECTED[key].label} customers`}
              size="sm"
              truncate="secondary"
              items={rowsIn(key).map((row) => ({
                id: row.id,
                primary: row.customer,
                secondary: [plural(row.charges, "charge"), row.meta].filter(Boolean).join(" · "),
                value: money.format(row.amount),
              }))}
            />
          </div>
        ))
      ) : (
        <ListView
          label="Affected customers"
          size="sm"
          items={[]}
          empty={{ title: "No customers affected", description: "Customers whose charges the run missed show here.", icon: CircleCheck }}
        />
      )}
      {affected.length && moreCustomers ? (
        <div className={styles.affectedFoot}>
          <p className={styles.quiet}>
            {moreCustomers.toLocaleString("en-US")} more{moreAmount !== null ? ` · ${money.format(moreAmount)}` : ""}
          </p>
          <Button size="sm" appearance="ghost" mode="neutral" onClick={() => onAction?.("show-all-affected")}>
            {`Show all ${customersTotal.toLocaleString("en-US")}`}
          </Button>
        </div>
      ) : null}
    </div>
  );

  const actionsTab = (
    <ListView
      label="Follow-up tasks"
      size="sm"
      truncate="secondary"
      items={tasks.map((task) => {
        const done = taskDone(task.id, task.done);
        return {
          id: task.id,
          primary: task.title,
          secondary: [task.owner.name, task.due ? `due ${task.due}` : null].filter(Boolean).join(" · "),
          name: task.owner.name,
          initials: task.owner.initials,
          src: task.owner.src,
          badge: done ? "Done" : "To do",
          badgeTone: done ? "success" : "neutral",
          primaryAction: done
            ? { id: "reopen", label: "Reopen", actionLabel: `Reopen ${task.title}` }
            : { id: "done", label: "Done", actionLabel: `Done: ${task.title}` },
        };
      })}
      onAction={(id, action) => toggleTask(id, action === "done")}
      empty={{ title: "No follow-ups yet", description: "Add the tasks that stop this from happening again.", icon: ListTodo }}
    />
  );

  const notesTab = (
    <CommentThread
      label="Incident notes"
      comments={thread}
      members={members}
      currentUserId={currentUserId}
      value={draft}
      onValueChange={setDraft}
      onSubmit={comment}
      submitAppearance="soft"
      placeholder="Add a note or @mention…"
      emptyTitle="No notes yet"
      emptyDescription="Notes from the people on the incident show here."
    />
  );

  const rail = (
    <aside className={styles.rail} aria-label="Incident details">
      <Card size="sm">
        <Tabs
          ariaLabel="Incident details"
          size="sm"
          value={tab}
          onChange={setTab}
          items={[
            { id: "affected", label: "Affected", count: customersTotal, content: affectedTab },
            { id: "actions", label: "Actions", count: openTasks, content: actionsTab },
            { id: "notes", label: "Notes", count: thread.length, content: notesTab },
          ]}
        />
      </Card>
    </aside>
  );

  /* ----- Drawer: the proposal only ----- */

  const openProposal = open?.kind === "proposal" && proposal && proposal.id === open.id ? proposal : undefined;
  const drawerBody = openProposal ? (
    <ApprovalCard
      title={openProposal.title}
      description={openProposal.description}
      risk={openProposal.risk}
      action={openProposal.action}
      facts={openProposal.facts}
      status={proposalStatus}
      resolvedBy={proposalStatus === "pending" ? undefined : decision ? "you" : incident.owner.name}
      resolvedAt={proposalStatus === "pending" ? undefined : decision ? "just now" : undefined}
      onApprove={() => decide("approved")}
      onDeny={() => decide("denied")}
    />
  ) : null;

  /* ----- Page ----- */

  let body;
  if (error) {
    body = <LoadError size="lg" message={error.title} reference={error.reference} onRetry={onRetry} />;
  } else if (loading) {
    body = (
      <>
        <div className="layout-metrics">
          {[0, 1, 2, 3].map((key) => (
            <Skeleton key={key} layout="card" lines={2} label={key === 0 ? "Loading the impact" : undefined} />
          ))}
        </div>
        <div className={cx("layout-split--primary", styles.split)}>
          <Skeleton layout="list" lines={8} label="Loading the timeline" />
          <div className={styles.rail}>
            <Skeleton layout="list" lines={5} label="Loading affected customers" />
          </div>
        </div>
      </>
    );
  } else {
    body = (
      <>
        {proposalAlert}
        {postmortemCard}
        {impact}
        <div className={cx("layout-split--primary", styles.split)}>
          {timeline}
          {rail}
        </div>
      </>
    );
  }

  return (
    <div
      ref={ref}
      {...nisthaAttr("incident-timeline")}
      className={cx("layout-shell layout-shell--inset layout-shell--viewport", styles.shell, className)}
    >
      <div className={cx("layout-app", narrow && styles.appNarrow)}>
        {narrow ? null : (
          <AppNav label="App" workspace={workspace} groups={NAV} active="overview" onNavigate={(id) => go(id as IncidentDestination)} user={user} />
        )}
        <main className={cx("layout-canvas layout-canvas--sticky-header", styles.page)} aria-label={incident.title} aria-busy={loading || undefined}>
          {header}
          <div className={cx("layout-content", styles.body)}>{body}</div>
        </main>
      </div>
      {narrow ? (
        <Drawer open={navOpen} onClose={() => setNavOpen(false)} side="left" size="sm" title={workspace.name} eyebrow="App">
          <AppNav label="App" workspace={workspace} groups={NAV} active="overview" onNavigate={(id) => go(id as IncidentDestination)} user={user} inDrawer />
        </Drawer>
      ) : null}
      <Drawer
        open={Boolean(openProposal)}
        onClose={() => setOpen(null)}
        side="right"
        size="md"
        fullScreenBelow="sm"
        title={openProposal?.agent ?? "Proposal"}
        eyebrow={proposalStatus === "pending" ? "Waiting on you" : "Proposal"}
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
