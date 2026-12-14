"use client";

import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  ArrowRight,
  Ban,
  Bot,
  CircleCheck,
  Copy,
  Download,
  Eye,
  FileText,
  Filter,
  Inbox,
  KeyRound,
  LayoutGrid,
  ListChecks,
  LogIn,
  Menu,
  Pencil,
  Play,
  Plus,
  ScrollText,
  Search,
  Server,
  Settings,
  ShieldX,
  Trash2,
  Users,
} from "lucide-react";
import { Avatar } from "../Avatar";
import { Badge } from "../Badge";
import type { BadgeTone } from "../Badge/Badge.types";
import { Button } from "../Button";
import { LucideByName, type KitIcon } from "../Button/lucideName";
import { DateRangePicker } from "../DateRangePicker";
import { Drawer } from "../Drawer";
import { Empty } from "../Empty";
import { IconButton } from "../IconButton";
import { Input } from "../Input";
import { ListView } from "../ListView";
import type { ListViewItem } from "../ListView/ListView.types";
import { PageHeader } from "../PageHeader";
import { Section } from "../Section";
import { SegmentedControl } from "../SegmentedControl";
import { Select } from "../Select";
import { AppNav, type AppNavGroup } from "../shared/appNav";
import { cx } from "../shared/cx";
import { nisthaAttr } from "../shared/inspect";
import { Skeleton } from "../Skeleton";
import { Table } from "../Table";
import type { TableColumn, TableRow, TableRowAction } from "../Table/Table.types";
import { Toast } from "../Toast";
import { SAMPLE_AUDIT_EVENTS, SAMPLE_AUDIT_RANGE, SAMPLE_AUDIT_USER, SAMPLE_AUDIT_WORKSPACE } from "./auditLog.sample";
import type {
  AuditLogAction,
  AuditLogActionType,
  AuditLogActor,
  AuditLogActorFilter,
  AuditLogDestination,
  AuditLogEvent,
  AuditLogFilters,
  AuditLogNavigateDetail,
  AuditLogRange,
  AuditLogResource,
  AuditLogResourceType,
  AuditLogScreenProps,
} from "./AuditLogScreen.types";
import styles from "./AuditLogScreen.module.css";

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

/* The shared Northwind app nav, with Audit log under Settings. */
const NAV: AppNavGroup[] = [
  { rows: [
    { id: "overview", label: "Overview", icon: LayoutGrid },
    { id: "inbox", label: "Inbox", icon: Inbox },
    { id: "customers", label: "Customers", icon: Users },
    { id: "agents-menu", label: "Agents", icon: Bot, items: [
      { id: "agents", label: "All agents" },
      { id: "runs", label: "Runs" },
    ] },
    { id: "settings-menu", label: "Settings", icon: Settings, items: [
      { id: "settings", label: "Preferences" },
      { id: "audit-log", label: "Audit log" },
    ] },
  ] },
];

/**
 * Action in words with a tone and an icon: never colour alone. Routine actions stay neutral, so only
 * Deleted, Sign-in failed (danger) and Permission changed (warning) stand out.
 */
const ACTION: Record<AuditLogActionType, { label: string; tone: BadgeTone; icon: KitIcon }> = {
  created: { label: "Created", tone: "neutral", icon: Plus },
  updated: { label: "Updated", tone: "neutral", icon: Pencil },
  deleted: { label: "Deleted", tone: "danger", icon: Trash2 },
  approved: { label: "Approved", tone: "neutral", icon: CircleCheck },
  denied: { label: "Denied", tone: "neutral", icon: Ban },
  ran: { label: "Ran", tone: "neutral", icon: Play },
  "signed-in": { label: "Signed in", tone: "neutral", icon: LogIn },
  "permission-changed": { label: "Permission changed", tone: "warning", icon: KeyRound },
};

const SIGN_IN_FAILED = { label: "Sign-in failed", tone: "danger" as BadgeTone, icon: ShieldX };

const RESOURCE: Record<AuditLogResourceType, { label: string; icon: KitIcon }> = {
  agent: { label: "Agent", icon: Bot },
  customer: { label: "Customer", icon: Users },
  invoice: { label: "Invoice", icon: FileText },
  plan: { label: "Plan", icon: ListChecks },
  setting: { label: "Setting", icon: Settings },
};

const KIND_LABEL: Record<AuditLogActorFilter, string> = {
  all: "All",
  people: "People",
  agents: "Agents",
  system: "System",
};

const ALL = "all";

const DEFAULT_FILTERS: AuditLogFilters = { actorKind: "all", query: "", actorId: ALL, action: ALL, resource: ALL };

/* Exact times in UTC, so the server and the browser print the same words. */
const exactFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  second: "2-digit",
  timeZone: "UTC",
});

function exact(at: string): string {
  const date = new Date(at);
  return Number.isNaN(date.getTime()) ? at : `${exactFormat.format(date)} UTC`;
}

/* The event's day label as given; left out, the day it falls on in UTC, like "Friday 20 November". */
const dayFormat = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });

function dayOf(event: AuditLogEvent): string {
  if (event.day) return event.day;
  const date = new Date(event.at);
  return Number.isNaN(date.getTime()) ? event.at.slice(0, 10) : dayFormat.format(date);
}

/** Events in their order, one group per day, with the count in words. */
function byDay(events: AuditLogEvent[]): { id: string; label: string; count: number }[] {
  const days = new Map<string, number>();
  for (const event of events) {
    const day = dayOf(event);
    days.set(day, (days.get(day) ?? 0) + 1);
  }
  return [...days].map(([day, count]) => ({ id: day, label: day, count }));
}

function plural(count: number, word: string) {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

function actionView(event: AuditLogEvent): { label: string; tone: BadgeTone; icon: KitIcon } {
  if (event.action === "signed-in" && event.outcome === "failed") return SIGN_IN_FAILED;
  const view = ACTION[event.action];
  return event.outcome === "failed" ? { ...view, label: `${view.label}, failed`, tone: "danger" } : view;
}

function matchesKind(actor: AuditLogActor, kind: AuditLogActorFilter) {
  if (kind === "all") return true;
  if (kind === "people") return actor.kind === "person";
  if (kind === "agents") return actor.kind === "agent";
  return actor.kind === "system";
}

/** Where a resource link goes. */
function resourceTarget(resource: AuditLogResource): [AuditLogDestination, AuditLogNavigateDetail] {
  switch (resource.type) {
    case "customer":
      return ["customer", { customerId: resource.id }];
    case "invoice":
      return ["customer", { customerId: resource.customerId, invoiceId: resource.id }];
    case "agent":
      return ["agent", { agentId: resource.id }];
    case "plan":
      return ["plan", { planId: resource.id, agentId: resource.agentId }];
    default:
      return ["settings", { section: resource.id }];
  }
}

/** The action Badge: the word, a tone and an icon. */
function ActionBadge({ event }: { event: AuditLogEvent }) {
  const view = actionView(event);
  return (
    <Badge tone={view.tone} icon={view.icon} size="sm">
      {view.label}
    </Badge>
  );
}

/**
 * The Time column: a ghost Button with the clock label that opens and closes the event in place
 * (aria-expanded, aria-controls on the open detail), inside a <time> with the exact time as its title. Button takes text only and owns its font, so the label stays in the sans face. `label` names the row for Table (row menu: Actions for …).
 */
function TimeCell({
  event,
  open,
  controls,
  onToggle,
}: {
  event: AuditLogEvent;
  label: string;
  open: boolean;
  controls: string;
  onToggle: () => void;
}) {
  return (
    <time dateTime={event.at} title={exact(event.at)} className={styles.time}>
      <Button
        appearance="ghost"
        mode="neutral"
        size="sm"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={open ? controls : undefined}
      >
        {event.when ?? exact(event.at)}
      </Button>
    </time>
  );
}

/** Who acted: an Avatar for a person, the agent's icon for an agent, Server for the system. */
function ActorCell({ actor }: { actor: AuditLogActor }) {
  return (
    <span className={styles.actor}>
      {actor.kind === "person" ? (
        <Avatar name={actor.name} src={actor.src} tone={actor.tone} size="sm" />
      ) : (
        <span className={styles.actorIcon} aria-hidden="true">
          <LucideByName name={actor.kind === "agent" ? (actor.icon ?? Bot) : Server} size={16} />
        </span>
      )}
      <span className={styles.actorText}>
        <span className={styles.actorName}>{actor.name}</span>
        {actor.kind === "agent" && actor.onBehalfOf ? (
          <span className={styles.subtle}>Agent, on behalf of {actor.onBehalfOf.name}</span>
        ) : actor.kind === "system" ? (
          <span className={styles.subtle}>System</span>
        ) : null}
      </span>
    </span>
  );
}

/** The resource: a link-style Button with the type's icon that calls onNavigate. No resource reads —. */
function ResourceCell({ resource, onOpen }: { resource?: AuditLogResource; onOpen: () => void }) {
  if (!resource) {
    return (
      <span className={styles.subtle}>
        <span aria-hidden="true">—</span>
        <span className={styles.srOnly}>No resource</span>
      </span>
    );
  }
  return (
    <Button appearance="ghost" mode="neutral" size="sm" iconStart={RESOURCE[resource.type].icon} onClick={onOpen}>
      {resource.label}
    </Button>
  );
}

/** The live note: a kit Toast (role=status). key makes the same words announce again. */
interface Note {
  key: number;
  title: string;
}

/**
 * Screen: the workspace audit log on one page. The shared Northwind app nav (Audit log under
 * Settings; in a Drawer below --grid-breakpoint-md), a PageHeader with a DateRangePicker and Export
 * CSV, the filters (All / People / Agents / System with counts, search, Actor, Action type and
 * Resource), then the events by day: a Table (cards below --grid-breakpoint-sm) with time, actor,
 * action, resource, details, source and a row menu. An event opens in place under its row: what
 * changed as Field / Before / After, the request, the linked run and Open resource. Load more at the
 * end. Renders its own `<main>`; loading, empty and filtered empty are built in.
 */
export function AuditLogScreen({
  events = SAMPLE_AUDIT_EVENTS,
  selectedId: selectedProp,
  onSelect,
  filters: filtersProp,
  onFiltersChange,
  range: rangeProp,
  onRangeChange,
  onExport,
  onAction,
  onNavigate,
  hasMore = false,
  onLoadMore,
  workspace = SAMPLE_AUDIT_WORKSPACE,
  user = SAMPLE_AUDIT_USER,
  loading = false,
  empty = false,
  className,
  ref,
}: AuditLogScreenProps) {
  const narrow = useBelow("--grid-breakpoint-md", "64rem");
  const cards = useBelow("--grid-breakpoint-sm", "40rem");
  /* Below --grid-breakpoint-lg the nav and six columns don't fit side by side, so IP / source moves to the drawer. */
  const compact = useBelow("--grid-breakpoint-lg", "80rem");
  const [navOpen, setNavOpen] = useState(false);
  const [localSelected, setLocalSelected] = useState<string | null>(null);
  const [localFilters, setLocalFilters] = useState<AuditLogFilters>(DEFAULT_FILTERS);
  const [localRange, setLocalRange] = useState<AuditLogRange>(SAMPLE_AUDIT_RANGE);
  const [note, setNote] = useState<Note | null>(null);
  /* Load more stays Loading… until the events grow or hasMore turns false. */
  const [pendingFrom, setPendingFrom] = useState<number | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const uid = useId();

  const selectedId = selectedProp !== undefined ? selectedProp : localSelected;
  const filters = filtersProp ?? localFilters;
  const range = rangeProp ?? localRange;
  const pending = pendingFrom !== null && pendingFrom === events.length && hasMore;
  const noEvents = empty || events.length === 0;

  const counts: Record<AuditLogActorFilter, number> = {
    all: events.length,
    people: events.filter((event) => event.actor.kind === "person").length,
    agents: events.filter((event) => event.actor.kind === "agent").length,
    system: events.filter((event) => event.actor.kind === "system").length,
  };

  /* The actors in the loaded events: people first, then agents, then the system, each by name. */
  const actors = useMemo(() => {
    const seen = new Map<string, AuditLogActor>();
    for (const event of events) if (!seen.has(event.actor.id)) seen.set(event.actor.id, event.actor);
    const order = { person: 0, agent: 1, system: 2 };
    return [...seen.values()].sort((a, b) => order[a.kind] - order[b.kind] || a.name.localeCompare(b.name, "en"));
  }, [events]);

  const needle = filters.query.trim().toLowerCase();
  const visible = events.filter(
    (event) =>
      matchesKind(event.actor, filters.actorKind) &&
      (filters.actorId === ALL || event.actor.id === filters.actorId) &&
      (filters.action === ALL || event.action === filters.action) &&
      (filters.resource === ALL || event.resource?.type === filters.resource) &&
      (!needle ||
        [
          event.actor.name,
          event.actor.onBehalfOf?.name,
          actionView(event).label,
          event.resource?.label,
          event.summary,
          event.source.client,
          event.source.ip,
          event.id,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(needle)),
  );
  const selected = events.find((event) => event.id === selectedId) ?? null;

  /* "/" puts focus in search, unless focus is already in a text field or a dialog. */
  useEffect(() => {
    if (loading || noEvents) return;
    function onKey(event: KeyboardEvent) {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target instanceof Element ? event.target : null;
      if (target?.closest("input, textarea, select, [contenteditable='true'], [role='dialog']")) return;
      event.preventDefault();
      searchRef.current?.focus();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [loading, noEvents]);

  function say(title: string) {
    setNote((current) => ({ key: (current?.key ?? 0) + 1, title }));
  }

  function go(destination: AuditLogDestination, detail?: AuditLogNavigateDetail) {
    setNavOpen(false);
    onNavigate?.(destination, detail);
  }

  function select(id: string | null) {
    setLocalSelected(id);
    onSelect?.(id);
  }

  function changeFilters(patch: Partial<AuditLogFilters>) {
    const next = { ...filters, ...patch };
    setLocalFilters(next);
    onFiltersChange?.(next);
  }

  function clearFilters() {
    setLocalFilters(DEFAULT_FILTERS);
    onFiltersChange?.(DEFAULT_FILTERS);
  }

  function changeRange(next: { start: string; end?: string }) {
    setLocalRange(next);
    onRangeChange?.(next);
  }

  function openResource(event: AuditLogEvent) {
    if (!event.resource) return;
    const [destination, detail] = resourceTarget(event.resource);
    go(destination, detail);
  }

  function act(event: AuditLogEvent, action: AuditLogAction) {
    if (action === "view") select(event.id);
    if (action === "copy-id") {
      navigator.clipboard?.writeText(event.id).catch(() => undefined);
      say(`Event ID ${event.id} copied`);
    }
    if (action === "filter-actor") {
      const kind: AuditLogActorFilter = matchesKind(event.actor, filters.actorKind) ? filters.actorKind : "all";
      changeFilters({ actorId: event.actor.id, actorKind: kind });
      say(`Showing ${event.actor.name}’s events`);
    }
    if (action === "open-resource") openResource(event);
    onAction?.(action, event.id);
  }

  function loadMore() {
    if (pending) return;
    setPendingFrom(events.length);
    onLoadMore?.();
  }

  function menu(event: AuditLogEvent): { id: AuditLogAction; label: string; icon: KitIcon }[] {
    return [
      { id: "view", label: "View details", icon: Eye },
      { id: "copy-id", label: "Copy event ID", icon: Copy },
      { id: "filter-actor", label: `Filter by ${event.actor.name}`, icon: Filter },
    ];
  }

  function rowLabel(event: AuditLogEvent) {
    return `${event.actor.name}, ${actionView(event).label}, ${event.when ?? exact(event.at)}`;
  }

  /** The open event's detail id, for aria-controls. */
  function detailId(id: string) {
    return `${uid}-event-${id}`;
  }

  /** The Time button, a card's chevron and View details open an event; the same control closes it. */
  function toggle(id: string) {
    select(selectedId === id ? null : id);
  }

  /* ----- Header ----- */

  const headerActions = (
    <>
      {narrow ? (
        <IconButton icon={Menu} ariaLabel="Menu" appearance="ghost" mode="neutral" aria-expanded={navOpen} onClick={() => setNavOpen(true)} />
      ) : null}
      {/* The range and Export CSV share one row: the range gives up width first, so Export never wraps under it. */}
      <div className={styles.tools}>
        <div className={styles.rangeSlot}>
          <DateRangePicker
            id={`${uid}-range`}
            size="sm"
            value={range}
            onValueChange={changeRange}
            disabled={loading}
            weekStart={1}
          />
        </div>
        {noEvents && !loading ? null : (
          <div className={styles.exportSlot}>
            <Button appearance="outline" mode="neutral" size="sm" iconStart={Download} onClick={() => onExport?.()} disabled={loading}>
              Export CSV
            </Button>
          </div>
        )}
      </div>
    </>
  );

  /* ----- Filters ----- */

  const actorOptions = [
    { value: ALL, label: "All actors" },
    ...actors.map((actor) => ({
      value: actor.id,
      label: actor.kind === "agent" ? `${actor.name} · Agent` : actor.kind === "system" ? `${actor.name} · System` : actor.name,
    })),
  ];

  const filterBar = (
    <div className={styles.filters} role="search" aria-label="Filter events">
      <div className={styles.kindSlot}>
        <SegmentedControl
          size="sm"
          ariaLabel="Show"
          value={filters.actorKind}
          onChange={(value) => changeFilters({ actorKind: value as AuditLogActorFilter })}
          disabled={loading}
          items={(Object.keys(KIND_LABEL) as AuditLogActorFilter[]).map((value) => ({
            value,
            label: loading ? KIND_LABEL[value] : `${KIND_LABEL[value]} ${counts[value]}`,
          }))}
        />
      </div>
      <div className={styles.searchSlot}>
        <Input
          ref={searchRef}
          id={`${uid}-search`}
          type="search"
          size="sm"
          iconStart={Search}
          ariaLabel="Search events"
          placeholder="Search events"
          aria-keyshortcuts="/"
          value={filters.query}
          onChange={(value) => changeFilters({ query: value })}
          disabled={loading}
        />
      </div>
      <div className={styles.selectSlot}>
        <Select
          size="sm"
          id={`${uid}-actor`}
          ariaLabel="Actor"
          value={filters.actorId}
          onChange={(value) => changeFilters({ actorId: value as string })}
          disabled={loading}
          options={actorOptions}
        />
      </div>
      <div className={styles.selectSlot}>
        <Select
          size="sm"
          id={`${uid}-action`}
          ariaLabel="Action type"
          value={filters.action}
          onChange={(value) => changeFilters({ action: value as AuditLogFilters["action"] })}
          disabled={loading}
          options={[
            { value: ALL, label: "All actions" },
            ...(Object.keys(ACTION) as AuditLogActionType[]).map((value) => ({ value, label: ACTION[value].label })),
          ]}
        />
      </div>
      <div className={styles.selectSlot}>
        <Select
          size="sm"
          id={`${uid}-resource`}
          ariaLabel="Resource"
          value={filters.resource}
          onChange={(value) => changeFilters({ resource: value as AuditLogFilters["resource"] })}
          disabled={loading}
          options={[
            { value: ALL, label: "All resources" },
            ...(Object.keys(RESOURCE) as AuditLogResourceType[]).map((value) => ({ value, label: RESOURCE[value].label })),
          ]}
        />
      </div>
    </div>
  );

  /* ----- List ----- */

  /* Below --grid-breakpoint-lg IP / source moves into the open event; below --grid-breakpoint-md Details does too. */
  const columns: TableColumn[] = [
    { key: "time", header: "Time", compact: true, sortable: true, sortValue: (row) => row.__at as number },
    { key: "actor", header: "Actor" },
    { key: "action", header: "Action", compact: true },
    { key: "resource", header: "Resource" },
    ...(narrow ? [] : [{ key: "details", header: "Details" }]),
    ...(compact ? [] : [{ key: "source", header: "IP / source", compact: true }]),
  ];

  const rows: TableRow[] = visible.map((event) => ({
    time: (
      <TimeCell
        event={event}
        label={rowLabel(event)}
        open={event.id === selectedId}
        controls={detailId(event.id)}
        onToggle={() => toggle(event.id)}
      />
    ),
    actor: <ActorCell actor={event.actor} />,
    /* Keyed by event: Table keeps rows by position, so without the key a filter switch would hand this
       Badge another event's action and it would crossfade as if the action had changed. */
    action: <ActionBadge key={event.id} event={event} />,
    resource: <ResourceCell resource={event.resource} onOpen={() => openResource(event)} />,
    details: <span className={styles.details}>{event.summary}</span>,
    source: (
      <span className={styles.source}>
        <span>{event.source.client}</span>
        {event.source.ip ? <span className={styles.subtle}>{event.source.ip}</span> : null}
      </span>
    ),
    id: event.id,
    __day: dayOf(event),
    __at: new Date(event.at).getTime() || 0,
  }));

  const rowActions = (row: TableRow): TableRowAction[] => {
    const event = visible.find((item) => item.id === row.id);
    if (!event) return [];
    return menu(event).map((item) => ({ label: item.label, icon: item.icon, onClick: () => act(event, item.id) }));
  };

  const days = byDay(visible);
  const dayCount = new Map(days.map((day) => [day.id, day.count]));

  /* One header row per day, with the count in words. */
  const groupBy = (row: TableRow) => {
    const day = row.__day as string;
    return { id: day, label: day, meta: plural(dayCount.get(day) ?? 0, "event") };
  };

  /* A failed sign-in (or any failed action) is tinted; its Badge says it in words. */
  const rowTone = (row: TableRow) => {
    const event = visible.find((item) => item.id === row.id);
    return event?.outcome === "failed" ? "danger" : "default";
  };

  const cardItems: ListViewItem[] = visible.map((event) => {
    const view = actionView(event);
    const by = event.actor.kind === "agent" && event.actor.onBehalfOf ? ` for ${event.actor.onBehalfOf.name}` : "";
    return {
      id: event.id,
      group: dayOf(event),
      primary: event.summary,
      /* Who, then the action word and time in the note; the resource is in the open event (Open resource). */
      secondary: `${event.actor.name}${by}`,
      ...(event.actor.kind === "person"
        ? { name: event.actor.name, src: event.actor.src, avatarTone: event.actor.tone }
        : { icon: event.actor.kind === "agent" ? (event.actor.icon ?? Bot) : Server }),
      /* The action word sits in the note line: a Badge beside the summary leaves it no room on a phone. */
      note: `${view.label} · ${event.when ?? exact(event.at)}`,
      noteTone: view.tone === "danger" ? "danger" : view.tone === "warning" ? "warning" : "neutral",
      actions: menu(event).map((item) => ({ id: item.id, label: item.label, icon: item.icon })),
      detail: eventDetail(event),
    };
  });

  const filterWords = [
    filters.actorKind === "all" ? null : KIND_LABEL[filters.actorKind].toLowerCase(),
    filters.actorId === ALL ? null : `by ${actors.find((actor) => actor.id === filters.actorId)?.name ?? filters.actorId}`,
    filters.action === ALL ? null : ACTION[filters.action].label.toLowerCase(),
    filters.resource === ALL ? null : `on ${RESOURCE[filters.resource].label.toLowerCase()}s`,
    needle ? `matching “${filters.query.trim()}”` : null,
  ].filter(Boolean);
  const caption = `Audit log for ${workspace.name}, ${range.start}${range.end ? ` to ${range.end}` : ""}${filterWords.length ? `: ${filterWords.join(", ")}` : ""}. ${plural(visible.length, "event")} shown.`;

  let list;
  if (loading) {
    list = cards ? (
      <Skeleton layout="list" lines={6} label="Loading events" />
    ) : (
      <div className={styles.tableSlot}>
        <Table size="sm" columns={columns} rows={[]} state="loading" caption="Audit log" />
      </div>
    );
  } else if (visible.length === 0) {
    list = (
      <Empty
        kind="no-results"
        size="md"
        outlined
        title="No events match"
        description="Try another actor, action, resource or date range."
        actions={
          <Button appearance="outline" mode="neutral" size="sm" onClick={clearFilters}>
            Clear filters
          </Button>
        }
      />
    );
  } else if (cards) {
    list = (
      <ListView
        label={caption}
        items={cardItems}
        groups={days.map((day) => ({ id: day.id, label: day.label, total: plural(day.count, "event") }))}
        size="lg"
        expanded={selected ? [selected.id] : []}
        onExpandedChange={(ids) => select(ids.find((id) => id !== selectedId) ?? null)}
        onAction={(id, actionId) => {
          const event = visible.find((item) => item.id === id);
          if (event) act(event, actionId as AuditLogAction);
        }}
      />
    );
  } else {
    list = (
      <div className={styles.tableSlot}>
        {/* sm keeps 40px rows (32px controls plus padding) with tighter cell sides, so all six columns fit at 1440. */}
        <Table
          size="sm"
          columns={columns}
          rows={rows}
          rowActions={rowActions}
          caption={caption}
          groupBy={groupBy}
          rowTone={rowTone}
          expanded={selected && visible.includes(selected) ? { id: selected.id, content: eventDetail(selected) } : undefined}
        />
      </div>
    );
  }

  const more =
    !loading && hasMore && onLoadMore && visible.length > 0 ? (
      <div className={styles.more}>
        <Button appearance="outline" mode="neutral" size="sm" loading={pending} onClick={loadMore}>
          {pending ? "Loading…" : "Load more"}
        </Button>
      </div>
    ) : null;

  /* ----- The open event ----- */

  /**
   * What changed, the request and the linked run, then Copy event ID and Open resource (the page's one
   * solid primary, shown only while an event is open). Details and IP / source come in here where
   * their columns are hidden.
   */
  function eventDetail(event: AuditLogEvent) {
    const request = event.request;
    return (
      <div id={detailId(event.id)} className={styles.detail} role="group" aria-label={`Event ${event.id}`}>
        {narrow && !cards ? <p className={styles.summary}>{event.summary}</p> : null}
        <div className={styles.detailBody}>
          {event.changes?.length ? (
            <div className={cx(styles.detailPart, styles.changesPart)}>
              <Section title="What changed" headingLevel={3} size="sm">
                <div className={styles.changesSlot}>
                  {/* Three short values: every column fits its content. On a phone the open card is narrow, so
                      each change stacks: the field on top, before and after under it. */}
                  <Table
                    size="sm"
                    stack={cards}
                    caption={`${plural(event.changes.length, "field")} changed. Before is the old value, After the new one.`}
                    columns={[
                      { key: "field", header: "Field", compact: true },
                      { key: "before", header: "Before", compact: true },
                      { key: "after", header: "After", compact: true },
                    ]}
                    rows={event.changes.map((change) => ({
                      field: change.field,
                      before: change.before ?? <span className={styles.subtle}>Not set</span>,
                      after: change.after ?? <span className={styles.subtle}>Removed</span>,
                    }))}
                  />
                </div>
              </Section>
            </div>
          ) : null}
          <div className={styles.detailPart}>
            <Section title="Request" headingLevel={3} size="sm">
              <div className={styles.request}>
                {request ? <span>{`${request.method} ${request.path}`}</span> : null}
                <span>{[request?.requestId, event.source.client, compact ? event.source.ip : undefined].filter(Boolean).join(" · ")}</span>
                {event.actor.onBehalfOf ? <span>{`On behalf of ${event.actor.onBehalfOf.name}`}</span> : null}
                <time dateTime={event.at}>{exact(event.at)}</time>
              </div>
            </Section>
          </div>
        </div>
        {event.run ? (
          <ListView
            label={`Run linked to event ${event.id}`}
            size="xs"
            interaction="drill"
            onOpen={() => event.run && go("run", { runId: event.run.runId, agentId: event.run.agentId })}
            items={[{ id: event.run.runId, primary: `Linked run ${event.run.runId}`, secondary: "Open in Run / Handoffs", icon: Play }]}
          />
        ) : null}
        <div className={styles.detailActions}>
          <Button appearance="outline" mode="neutral" size="sm" iconStart={Copy} onClick={() => act(event, "copy-id")}>
            Copy event ID
          </Button>
          {event.resource ? (
            <Button appearance="solid" mode="primary" size="sm" iconEnd={ArrowRight} onClick={() => act(event, "open-resource")}>
              Open resource
            </Button>
          ) : null}
        </div>
      </div>
    );
  }

  /* ----- Page ----- */

  let body;
  if (!loading && noEvents) {
    body = (
      <Empty
        kind="first-use"
        size="lg"
        icon={ScrollText}
        title="No events yet"
        description={`Sign-ins, changes, approvals and agent runs in ${workspace.name} show here as they happen.`}
      />
    );
  } else {
    body = (
      <>
        {filterBar}
        {list}
        {more}
      </>
    );
  }

  const nav = (inDrawer?: boolean) => (
    <AppNav
      label="App"
      workspace={workspace}
      groups={NAV}
      active="audit-log"
      onNavigate={(id) => go(id as AuditLogDestination)}
      user={user}
      inDrawer={inDrawer}
    />
  );

  return (
    <div
      ref={ref}
      {...nisthaAttr("audit-log")}
      className={cx("layout-shell layout-shell--inset layout-shell--viewport", styles.shell, className)}
    >
      <div className={cx("layout-app", narrow && styles.appNarrow)}>
        {narrow ? null : nav()}
        <main
          className={cx("layout-canvas layout-canvas--sticky-header", styles.page)}
          aria-label="Audit log"
          aria-busy={loading || undefined}
        >
          <div className="layout-header">
            <PageHeader title="Audit log" subtitle={`Every action by people and agents in ${workspace.name} · ${plural(events.length, "event")}`} actions={headerActions} />
          </div>
          <div className={cx("layout-content", styles.body)}>{body}</div>
        </main>
      </div>
      {narrow ? (
        <Drawer open={navOpen} onClose={() => setNavOpen(false)} side="left" size="sm" title={workspace.name} eyebrow="App">
          {nav(true)}
        </Drawer>
      ) : null}
      <Toast key={note?.key} open={note !== null} onClose={() => setNote(null)} title={note?.title ?? ""} status="success" size="sm" />
    </div>
  );
}
