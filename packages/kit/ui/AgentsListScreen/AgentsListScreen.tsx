"use client";

import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  Bot,
  CircleCheck,
  CircleDashed,
  CirclePause,
  CircleX,
  Copy,
  FolderOpen,
  History,
  LayoutGrid,
  LayoutTemplate,
  LoaderCircle,
  Menu,
  Pause,
  Play,
  Plus,
  Search,
  ShieldCheck,
  ShieldQuestion,
  ShieldX,
  Trash2,
  TriangleAlert,
} from "lucide-react";
import { Alert } from "../Alert";
import { AlertDialog } from "../AlertDialog";
import { Badge } from "../Badge";
import type { BadgeTone } from "../Badge/Badge.types";
import { Button } from "../Button";
import { LucideByName, type KitIcon } from "../Button/lucideName";
import { Cell } from "../Cell";
import { Drawer } from "../Drawer";
import { Empty } from "../Empty";
import { Field } from "../Field";
import { IconButton } from "../IconButton";
import { Input } from "../Input";
import { ListView } from "../ListView";
import { Modal } from "../Modal";
import type { ListViewItem } from "../ListView/ListView.types";
import { PageHeader } from "../PageHeader";
import { Progress } from "../Progress";
import { Scorecard } from "../Scorecard";
import { Section } from "../Section";
import { SegmentedControl } from "../SegmentedControl";
import { Select } from "../Select";
import { AppNav, withBadge, type AppNavGroup } from "../shared/appNav";
import { Skeleton } from "../Skeleton";
import { Switch } from "../Switch";
import { Table } from "../Table";
import type { TableColumn, TableRow, TableRowAction } from "../Table/Table.types";
import { cx } from "../shared/cx";
import { nisthaAttr } from "../shared/inspect";
import { AGENT_STARTERS, SAMPLE_AGENTS, SAMPLE_AGENTS_USER, SAMPLE_AGENTS_WORKSPACE } from "./agentsList.sample";
import type {
  AgentsListAction,
  AgentsListAgent,
  AgentsListDestination,
  AgentsListFilter,
  AgentsListNavigateDetail,
  AgentsListPermissionLevel,
  AgentsListRunResult,
  AgentsListScreenProps,
  AgentsListStatus,
  AgentsListNewAgent,
} from "./AgentsListScreen.types";
import styles from "./AgentsListScreen.module.css";

export type {
  AgentsListAction,
  AgentsListAgent,
  AgentsListDestination,
  AgentsListFilter,
  AgentsListNavigateDetail,
  AgentsListPermissionLevel,
  AgentsListRun,
  AgentsListRunResult,
  AgentsListScreenProps,
  AgentsListStatus,
  AgentsListUser,
  AgentsListWorkspace,
} from "./AgentsListScreen.types";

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

/** Status in words with a tone icon: never colour alone. */
const STATUS: Record<AgentsListStatus, { label: string; tone: BadgeTone; icon: KitIcon; outline?: boolean }> = {
  active: { label: "Active", tone: "success", icon: CircleCheck },
  "needs-attention": { label: "Needs attention", tone: "warning", icon: TriangleAlert },
  paused: { label: "Paused", tone: "neutral", icon: CirclePause },
  draft: { label: "Draft", tone: "neutral", icon: CircleDashed, outline: true },
};

const RESULT: Record<AgentsListRunResult, { label: string; icon: KitIcon; tone: "success" | "danger" | "info"; dot: ListViewItem["dot"] }> = {
  succeeded: { label: "Succeeded", icon: CircleCheck, tone: "success", dot: "success" },
  failed: { label: "Failed", icon: CircleX, tone: "danger", dot: "danger" },
  running: { label: "Running", icon: LoaderCircle, tone: "info", dot: "info" },
};

const LEVEL: Record<AgentsListPermissionLevel, { label: string; icon: KitIcon }> = {
  auto: { label: "On its own", icon: ShieldCheck },
  ask: { label: "Asks first", icon: ShieldQuestion },
  never: { label: "Not allowed", icon: ShieldX },
};

const FILTER_LABEL: Record<AgentsListFilter, string> = {
  all: "All",
  active: "Active",
  paused: "Paused",
  "needs-attention": "Needs attention",
};

type SortKey = "last-run" | "name" | "success" | "cost";

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: "last-run", label: "Sort: Last run" },
  { value: "name", label: "Sort: Name" },
  { value: "success", label: "Sort: Success rate" },
  { value: "cost", label: "Sort: Cost" },
];

const ANYONE = "__anyone";

const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

function isOn(status: AgentsListStatus) {
  return status === "active" || status === "needs-attention";
}

function matchesFilter(agent: AgentsListAgent, filter: AgentsListFilter) {
  if (filter === "all") return true;
  if (filter === "active") return isOn(agent.status);
  return agent.status === filter;
}

function plural(count: number, word: string) {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

function StatusBadge({ status }: { status: AgentsListStatus }) {
  const view = STATUS[status];
  return (
    <Badge tone={view.tone} icon={view.icon} appearance={view.outline ? "outline" : "soft"} size="sm">
      {view.label}
    </Badge>
  );
}

/** The agent column: the name opens the drawer; the job sits under it. `label` names the row for Table. */
function AgentCell({ label, job, icon, onOpen }: { label: string; job: string; icon?: KitIcon; onOpen: () => void }) {
  return (
    <span className={styles.agent}>
      <span className={styles.agentNameSlot}>
        <Button appearance="ghost" mode="neutral" size="md" iconStart={icon ?? Bot} onClick={onOpen} className={styles.agentName}>
          {label}
        </Button>
      </span>
      <span className={styles.job}>{job}</span>
    </span>
  );
}

/** Success over 7 days: a neutral bar with its mono percent; amber only on an agent that needs attention. */
function SuccessCell({ agent }: { agent: AgentsListAgent }) {
  if (agent.successRate === undefined) return <NoValue label="No runs" />;
  return (
    <div className={styles.successBar}>
      <Progress
        size="sm"
        value={agent.successRate}
        showValue
        valuePosition="end"
        tone={agent.status === "needs-attention" ? "warning" : "neutral"}
        ariaLabel={`${agent.name} success, 7 days`}
      />
    </div>
  );
}

/** A dash for a figure an agent does not have yet, like a Draft's success and cost, named for screen readers. */
function NoValue({ label }: { label: string }) {
  return (
    <span className={styles.muted}>
      <span aria-hidden="true">—</span>
      <span className={styles.srOnly}>{label}</span>
    </span>
  );
}

function LastRunCell({ agent }: { agent: AgentsListAgent }) {
  if (!agent.lastRun) return <span className={styles.muted}>Never run</span>;
  const result = RESULT[agent.lastRun.result];
  return (
    <span className={styles.lastRun}>
      <span>{agent.lastRun.when}</span>
      <span className={cx(styles.result, styles[result.tone])}>
        <LucideByName name={result.icon} size={16} />
        {result.label}
      </span>
    </span>
  );
}

/** The starters in Start a new agent. Picking one opens the New agent setup Drawer, filled in from it. */
const STARTERS: ListViewItem[] = AGENT_STARTERS.map((starter) => ({
  id: starter.id,
  primary: starter.name,
  secondary: starter.job,
  icon: starter.icon,
}));
interface NewAgentSetup {
  templateId?: string;
  name: string;
  job: string;
  owner: string;
  model: string;
}

const MODELS = ["Balanced", "Deep", "Swift"];
const BLANK = "blank";
const BLANK_STARTER: ListViewItem = {
  id: BLANK,
  primary: "Blank",
  secondary: "Start from nothing: name the job, then pick tools and permissions",
  icon: Plus,
};

/**
 * Screen: every agent in the workspace on one page. An app SideNav (in a Drawer below
 * --grid-breakpoint-md), a PageHeader with the counts, Templates and New agent (both open the
 * Start a new agent Modal of starters; a pick opens the New agent setup Drawer on a Draft), a warning Alert
 * when an agent needs attention, the status filter with counts, search, owner and sort, then a Table of
 * agents (cards below --grid-breakpoint-sm) with status, owner, last run, success, cost, an on/off
 * Switch and a row menu. A row opens the detail Drawer: summary, stats, recent runs, the pending
 * plan, permissions and owner, linking to Run / Handoffs, Plan review and Agent permissions.
 * Renders its own `<main>`; loading and empty are built in.
 */
export function AgentsListScreen({
  agents: agentsProp = SAMPLE_AGENTS,
  selectedId: selectedProp,
  onSelect,
  onToggle,
  onCreate,
  onAction,
  onNavigate,
  filter: filterProp,
  onFilterChange,
  workspace = SAMPLE_AGENTS_WORKSPACE,
  user = SAMPLE_AGENTS_USER,
  loading = false,
  empty = false,
  className,
  ref,
}: AgentsListScreenProps) {
  const narrow = useBelow("--grid-breakpoint-md", "64rem");
  const cards = useBelow("--grid-breakpoint-sm", "40rem");
  /* Below --grid-breakpoint-lg the nav and eight columns don't fit side by side (a 1024 viewport
     leaves the Table about 46rem), so Success and Cost move to the Drawer and Owner shows the avatar. */
  const compact = useBelow("--grid-breakpoint-lg", "80rem");
  const [navOpen, setNavOpen] = useState(false);
  const [localSelected, setLocalSelected] = useState<string | null>(null);
  const [localFilter, setLocalFilter] = useState<AgentsListFilter>("all");
  const [query, setQuery] = useState("");
  const [owner, setOwner] = useState(ANYONE);
  const [sort, setSort] = useState<SortKey>("last-run");
  const [statusEdits, setStatusEdits] = useState<Record<string, AgentsListStatus>>({});
  const [removed, setRemoved] = useState<string[]>([]);
  const [copies, setCopies] = useState<AgentsListAgent[]>([]);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  /* Start a new agent: "templates" lists the starters first, "new" puts Blank first. Focus lands on the first row. */
  const [createFrom, setCreateFrom] = useState<"templates" | "new" | null>(null);
  /* New agent setup: the Draft being filled in from a starter (or Blank) before Create agent. */
  const [setup, setSetup] = useState<NewAgentSetup | null>(null);
  const [setupError, setSetupError] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const uid = useId();

  const selectedId = selectedProp !== undefined ? selectedProp : localSelected;
  const filter = filterProp ?? localFilter;

  /** The working list: the agents as given, with this visit's switches, deletes and copies. */
  const agents = useMemo(
    () =>
      [...agentsProp, ...copies]
        .filter((agent) => !removed.includes(agent.id))
        .map((agent) => (statusEdits[agent.id] ? { ...agent, status: statusEdits[agent.id] } : agent)),
    [agentsProp, copies, removed, statusEdits],
  );

  const noAgents = empty || agents.length === 0;
  const onCount = agents.filter((agent) => isOn(agent.status)).length;
  const counts: Record<AgentsListFilter, number> = {
    all: agents.length,
    active: onCount,
    paused: agents.filter((agent) => agent.status === "paused").length,
    "needs-attention": agents.filter((agent) => agent.status === "needs-attention").length,
  };
  const failing = agents.filter((agent) => agent.status === "needs-attention" && agent.issue);
  const owners = Array.from(new Set(agents.map((agent) => agent.owner.name))).sort((a, b) => a.localeCompare(b, "en"));

  const needle = query.trim().toLowerCase();
  const visible = agents.filter(
    (agent) =>
      matchesFilter(agent, filter) &&
      (owner === ANYONE || agent.owner.name === owner) &&
      (!needle || `${agent.name} ${agent.job} ${agent.owner.name}`.toLowerCase().includes(needle)),
  );
  const selected = agents.find((agent) => agent.id === selectedId) ?? null;
  const pendingDelete = agents.find((agent) => agent.id === confirmDelete) ?? null;

  /* "/" puts focus in search, unless focus is already in a text field. */
  useEffect(() => {
    if (loading || noAgents) return;
    function onKey(event: KeyboardEvent) {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target instanceof Element ? event.target : null;
      if (target?.closest("input, textarea, select, [contenteditable='true'], [role='dialog']")) return;
      event.preventDefault();
      searchRef.current?.focus();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [loading, noAgents]);

  function go(destination: AgentsListDestination, detail?: AgentsListNavigateDetail) {
    setNavOpen(false);
    onNavigate?.(destination, detail);
  }

  function select(id: string | null) {
    setLocalSelected(id);
    onSelect?.(id);
  }

  /** A pick in Start a new agent: close it and open the setup Drawer on a new Draft. */
  function startSetup(id: string) {
    const starter = AGENT_STARTERS.find((item) => item.id === id);
    setCreateFrom(null);
    setSetupError(false);
    setSetup({
      templateId: starter?.id,
      name: starter?.name ?? "",
      job: starter?.job ?? "",
      owner: user.name,
      model: starter?.model ?? MODELS[0],
    });
  }

  function createAgent() {
    if (!setup) return;
    const name = setup.name.trim();
    if (!name) {
      setSetupError(true);
      document.getElementById(`${uid}-new-name`)?.focus();
      return;
    }
    const starter = AGENT_STARTERS.find((item) => item.id === setup.templateId);
    const known = agents.find((agent) => agent.owner.name === setup.owner)?.owner;
    const owner = known ?? (setup.owner === user.name ? { name: user.name, email: user.email, src: user.src } : { name: setup.owner });
    const draft: AgentsListNewAgent = {
      templateId: setup.templateId,
      name,
      job: setup.job.trim(),
      owner,
      model: setup.model,
      permissions: starter?.permissions,
    };
    const id = `new-${copies.length + 1}`;
    setCopies((current) => [
      ...current,
      {
        id,
        name,
        job: draft.job || "No job yet",
        icon: starter?.icon,
        status: "draft",
        owner,
        model: draft.model,
        created: "Created today",
        cost: 0,
        permissions: draft.permissions ?? [],
      },
    ]);
    setSetup(null);
    /* The new Draft's Drawer opens, so focus has a home once the setup Drawer closes. */
    select(id);
    onCreate?.(draft);
  }

  function changeFilter(next: AgentsListFilter) {
    setLocalFilter(next);
    onFilterChange?.(next);
  }

  function clearFilters() {
    changeFilter("all");
    setOwner(ANYONE);
    setQuery("");
  }

  function toggle(agent: AgentsListAgent, on: boolean) {
    const original = agentsProp.find((item) => item.id === agent.id)?.status;
    const next: AgentsListStatus = on ? (original === "needs-attention" ? "needs-attention" : "active") : "paused";
    setStatusEdits((current) => ({ ...current, [agent.id]: next }));
    onToggle?.(agent.id, on);
  }

  function act(agent: AgentsListAgent, action: AgentsListAction) {
    if (action === "delete") {
      setConfirmDelete(agent.id);
      return;
    }
    if (action === "open") select(agent.id);
    if (action === "pause") toggle(agent, false);
    if (action === "resume") toggle(agent, true);
    if (action === "duplicate") {
      const id = `${agent.id}-copy-${copies.length + 1}`;
      setCopies((current) => [
        ...current,
        {
          ...agent,
          id,
          name: `${agent.name} copy`,
          status: "draft",
          created: "Created today",
          lastRun: undefined,
          successRate: undefined,
          cost: 0,
          stats: undefined,
          recentRuns: undefined,
          pendingPlan: undefined,
          issue: undefined,
        },
      ]);
    }
    onAction?.(agent.id, action);
  }

  function deleteConfirmed() {
    if (!pendingDelete) return;
    const id = pendingDelete.id;
    setConfirmDelete(null);
    setRemoved((current) => [...current, id]);
    if (selectedId === id) select(null);
    onAction?.(id, "delete");
  }

  function menu(agent: AgentsListAgent): { id: AgentsListAction; label: string; icon: KitIcon; danger?: boolean }[] {
    const on = isOn(agent.status);
    return [
      { id: "open", label: "Open", icon: FolderOpen },
      { id: "runs", label: "View runs", icon: History },
      { id: "permissions", label: "Edit permissions", icon: ShieldCheck },
      ...(agent.status === "draft"
        ? []
        : [on ? { id: "pause" as const, label: "Pause", icon: Pause } : { id: "resume" as const, label: "Resume", icon: Play }]),
      { id: "duplicate", label: "Duplicate", icon: Copy },
      { id: "delete", label: "Delete", icon: Trash2, danger: true },
    ];
  }

  /* ----- Header ----- */

  const subtitle = loading
    ? undefined
    : noAgents
      ? "No agents yet"
      : [plural(agents.length, "agent"), `${onCount} active`, counts["needs-attention"] ? `${counts["needs-attention"]} needs attention` : null]
          .filter(Boolean)
          .join(" · ");

  const headerActions = (
    <>
      {narrow ? (
        <IconButton
          icon={Menu}
          ariaLabel="Menu"
          appearance="ghost"
          mode="neutral"
          aria-expanded={navOpen}
          onClick={() => setNavOpen(true)}
        />
      ) : null}
      {noAgents && !loading ? null : (
        <>
          <Button appearance="outline" mode="neutral" iconStart={LayoutTemplate} onClick={() => setCreateFrom("templates")}>
            Templates
          </Button>
          <Button appearance="solid" mode="primary" iconStart={Plus} onClick={() => setCreateFrom("new")}>
            New agent
          </Button>
        </>
      )}
    </>
  );

  /* ----- Filters ----- */

  const filters = (
    <div className={styles.filters} role="search" aria-label="Filter agents">
      <div className={styles.status}>
        <SegmentedControl
          size="sm"
          ariaLabel="Status"
          value={filter}
          onChange={(value) => changeFilter(value as AgentsListFilter)}
          disabled={loading}
          items={(Object.keys(FILTER_LABEL) as AgentsListFilter[]).map((value) => ({
            value,
            label: loading ? FILTER_LABEL[value] : `${FILTER_LABEL[value]} ${counts[value]}`,
          }))}
        />
      </div>
      <div className={styles.search}>
        <Input
          ref={searchRef}
          id={`${uid}-search`}
          type="search"
          size="sm"
          iconStart={Search}
          ariaLabel="Search agents"
          placeholder="Search agents"
          aria-keyshortcuts="/"
          value={query}
          onChange={setQuery}
          disabled={loading}
        />
      </div>
      <div className={styles.owner}>
        <Select
          size="sm"
          id={`${uid}-owner`}
          ariaLabel="Owner"
          value={owner}
          onChange={(value) => setOwner(value as string)}
          disabled={loading}
          options={[{ value: ANYONE, label: "Any owner" }, ...owners.map((name) => ({ value: name, label: name }))]}
        />
      </div>
      {cards ? (
        <div className={styles.sort}>
          <Select
            size="sm"
            id={`${uid}-sort`}
            ariaLabel="Sort agents"
            value={sort}
            onChange={(value) => setSort(value as SortKey)}
            disabled={loading}
            options={SORT_OPTIONS}
          />
        </div>
      ) : null}
    </div>
  );

  /* ----- List ----- */

  const columns: TableColumn[] = [
    { key: "agent", header: "Agent", sortable: true, sortValue: (row) => row.__name as string },
    { key: "status", header: "Status" },
    { key: "owner", header: "Owner" },
    { key: "lastRun", header: "Last run", sortable: true, sortValue: (row) => row.__lastAt as number },
    ...(compact
      ? []
      : [
          { key: "success", header: "Success, 7 days", numeric: true, sortable: true, sortValue: (row: TableRow) => row.__success as number },
          { key: "cost", header: "Cost, this month", numeric: true, sortable: true, sortValue: (row: TableRow) => row.__cost as number },
        ]),
    { key: "on", header: "On" },
  ];

  const rows: TableRow[] = visible.map((agent) => ({
    agent: <AgentCell label={agent.name} job={agent.job} icon={agent.icon} onOpen={() => select(agent.id)} />,
    status: <StatusBadge status={agent.status} />,
    owner: (
      <Cell type="avatar" size="sm" name={agent.owner.name} src={agent.owner.src} avatarTone={agent.owner.tone} label={agent.owner.name} text={!compact} />
    ),
    lastRun: <LastRunCell agent={agent} />,
    success: <SuccessCell agent={agent} />,
    cost:
      agent.status === "draft" ? <NoValue label="No cost yet" /> : <span className={styles.figure}>{money.format(agent.cost ?? 0)}</span>,
    on: (
      <Switch
        size="sm"
        ariaLabel={`${agent.name} on`}
        checked={isOn(agent.status)}
        disabled={agent.status === "draft"}
        onChange={(checked) => toggle(agent, checked)}
      />
    ),
    __id: agent.id,
    __name: agent.name,
    __lastAt: agent.lastRun?.at ?? 0,
    __success: agent.successRate ?? -1,
    __cost: agent.cost ?? 0,
  }));

  const rowActions = (row: TableRow): TableRowAction[] => {
    const agent = visible.find((item) => item.id === row.__id);
    if (!agent) return [];
    return menu(agent).map((item) => ({
      label: item.label,
      icon: item.icon,
      mode: item.danger ? "danger" : undefined,
      onClick: () => act(agent, item.id),
    }));
  };

  const sortedCards = [...visible].sort((a, b) => {
    if (sort === "name") return a.name.localeCompare(b.name, "en");
    if (sort === "success") return (b.successRate ?? -1) - (a.successRate ?? -1);
    if (sort === "cost") return (b.cost ?? 0) - (a.cost ?? 0);
    return (b.lastRun?.at ?? 0) - (a.lastRun?.at ?? 0);
  });

  /* Cards below --grid-breakpoint-sm: the trailing lane holds the menu, the Switch and the drill chevron, so the
     status leads the note as a word (the Table keeps the Badge), then the last run and the success rate. */
  const cardItems: ListViewItem[] = sortedCards.map((agent) => {
    const note = [
      STATUS[agent.status].label,
      agent.lastRun ? agent.lastRun.when : "Never run",
      agent.lastRun?.result === "failed" ? RESULT.failed.label : null,
      agent.successRate === undefined ? null : `${agent.successRate}% success`,
    ]
      .filter(Boolean)
      .join(" · ");
    return {
      id: agent.id,
      primary: agent.name,
      secondary: agent.job,
      icon: agent.icon ?? Bot,
      note,
      noteTone: agent.lastRun?.result === "failed" ? "danger" : agent.status === "needs-attention" ? "warning" : "neutral",
      toggle: { checked: isOn(agent.status), label: `${agent.name} on`, disabled: agent.status === "draft" },
      actions: menu(agent).map((item) => ({ id: item.id, label: item.label, icon: item.icon, danger: item.danger })),
    };
  });

  const filterWords = [
    filter === "all" ? null : FILTER_LABEL[filter],
    owner === ANYONE ? null : `owned by ${owner}`,
    needle ? `matching “${query.trim()}”` : null,
  ].filter(Boolean);
  const caption = `Agents in ${workspace.name}${filterWords.length ? `: ${filterWords.join(", ")}` : ""}. ${plural(visible.length, "agent")} shown.`;

  let list;
  if (loading) {
    list = cards ? (
      <Skeleton layout="list" lines={5} label="Loading agents" />
    ) : (
      <Table columns={columns} rows={[]} state="loading" caption="Agents" />
    );
  } else if (visible.length === 0) {
    list = (
      <Empty
        kind="no-results"
        size="md"
        outlined
        title="No agents match"
        description="Try another status, owner or search word."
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
        size="lg"
        interaction="drill"
        onOpen={(id) => select(id)}
        onToggle={(id, checked) => {
          const agent = visible.find((item) => item.id === id);
          if (agent) toggle(agent, checked);
        }}
        onAction={(id, actionId) => {
          const agent = visible.find((item) => item.id === id);
          if (agent) act(agent, actionId as AgentsListAction);
        }}
      />
    );
  } else {
    list = (
      <div className={styles.table}>
        <Table columns={columns} rows={rows} rowActions={rowActions} caption={caption} />
      </div>
    );
  }

  /* ----- Drawer ----- */

  const drawerBody = selected ? (
    <div className={styles.detail}>
      <Section title="Summary" headingLevel={3} size="sm">
        <p className={styles.summary}>{selected.job}</p>
        <p className={styles.muted}>{[selected.model ? `Model: ${selected.model}` : null, selected.created].filter(Boolean).join(" · ")}</p>
        <Switch
          label={selected.status === "draft" ? "On (finish the draft to turn it on)" : "On"}
          checked={isOn(selected.status)}
          disabled={selected.status === "draft"}
          onChange={(checked) => toggle(selected, checked)}
        />
      </Section>
      {selected.issue ? (
        <Alert variant="warning" title={`${selected.name} needs attention`}>
          {selected.issue}
        </Alert>
      ) : null}
      {selected.stats ? (
        <Section title="This month" headingLevel={3} size="sm">
          <div className={cx("layout-metrics", styles.stats)}>
            <Scorecard size="sm" fill label="Runs" value={String(selected.stats.runs)} />
            <Scorecard size="sm" fill label="Success, 7 days" value={selected.successRate === undefined ? "—" : `${selected.successRate}%`} />
            <Scorecard size="sm" fill label="Avg time" value={selected.stats.avgTime} />
            <Scorecard size="sm" fill label="Cost" value={money.format(selected.cost ?? 0)} />
          </div>
        </Section>
      ) : null}
      <Section title="Recent runs" headingLevel={3} size="sm">
        {selected.recentRuns?.length ? (
          <ListView
            label={`Recent runs of ${selected.name}`}
            size="xs"
            interaction="drill"
            onOpen={(runId) => go("run", { agentId: selected.id, runId })}
            items={selected.recentRuns.map((run) => ({
              id: run.id,
              primary: run.title,
              secondary: [RESULT[run.result].label, run.duration, run.when].filter(Boolean).join(" · "),
              dot: RESULT[run.result].dot,
            }))}
          />
        ) : (
          <Empty kind="no-data" size="sm" title="No runs yet." />
        )}
      </Section>
      {selected.pendingPlan ? (
        <Alert
          variant="info"
          title="A plan waits for your OK"
          action={{
            label: "Review plan",
            appearance: "outline",
            onClick: () => go("plan", { agentId: selected.id, planId: selected.pendingPlan?.id }),
          }}
        >
          {`${selected.pendingPlan.title} · ${plural(selected.pendingPlan.steps, "step")} · proposed ${selected.pendingPlan.proposedAt}`}
        </Alert>
      ) : null}
      <Section
        title="Permissions"
        headingLevel={3}
        size="sm"
        actions={
          <Button appearance="outline" mode="neutral" size="sm" onClick={() => go("permissions", { agentId: selected.id })}>
            Edit permissions
          </Button>
        }
      >
        {selected.permissions?.length ? (
          <ListView
            label={`What ${selected.name} may do`}
            size="xs"
            items={selected.permissions.map((permission) => ({
              id: permission.id,
              primary: permission.label,
              value: LEVEL[permission.level].label,
              valueIcon: LEVEL[permission.level].icon,
            }))}
          />
        ) : (
          <Empty kind="no-data" size="sm" title="No permissions set." />
        )}
      </Section>
      <Section title="Owner" headingLevel={3} size="sm">
        <ListView
          label={`Owner of ${selected.name}`}
          size="xs"
          items={[{ id: "owner", primary: selected.owner.name, secondary: selected.owner.email, name: selected.owner.name, src: selected.owner.src, avatarTone: selected.owner.tone }]}
        />
      </Section>
    </div>
  ) : null;

  const drawerFooter = selected ? (
    <>
      {selected.status === "draft" ? null : (
        <Button
          appearance="outline"
          mode="neutral"
          size="sm"
          iconStart={isOn(selected.status) ? Pause : Play}
          onClick={() => act(selected, isOn(selected.status) ? "pause" : "resume")}
        >
          {isOn(selected.status) ? "Pause" : "Resume"}
        </Button>
      )}
      <Button appearance="outline" mode="neutral" size="sm" iconStart={History} onClick={() => go("runs", { agentId: selected.id })}>
        View runs
      </Button>
    </>
  ) : null;

  /* ----- New agent setup ----- */

  const setupStarter = setup ? AGENT_STARTERS.find((item) => item.id === setup.templateId) : undefined;
  const ownerNames = Array.from(new Set([user.name, ...agents.map((agent) => agent.owner.name)]));
  const setupBody = setup ? (
    <div className={styles.detail}>
      <div className={styles.setupLead}>
        <Badge tone="neutral" appearance="outline" icon={CircleDashed} size="sm">
          Draft
        </Badge>
        <span className={styles.muted}>{setupStarter ? `From the ${setupStarter.name} starter` : "From a blank agent"}</span>
      </div>
      <Section title="Basics" headingLevel={3} size="sm">
        <div className={styles.setupFields}>
          <Field label="Name" htmlFor={`${uid}-new-name`} required error={setupError ? "Give the agent a name." : undefined}>
            <Input
              id={`${uid}-new-name`}
              value={setup.name}
              placeholder="Like Late fees"
              error={setupError}
              onChange={(value) => {
                setSetupError(false);
                setSetup({ ...setup, name: value });
              }}
            />
          </Field>
          <Field label="Job" htmlFor={`${uid}-new-job`} hint="One line on what it takes off your plate.">
            <Input id={`${uid}-new-job`} value={setup.job} placeholder="Like Adds late fees to overdue invoices" onChange={(value) => setSetup({ ...setup, job: value })} />
          </Field>
          <Field label="Owner" htmlFor={`${uid}-new-owner`}>
            <Select
              id={`${uid}-new-owner`}
              value={setup.owner}
              onChange={(value) => setSetup({ ...setup, owner: value as string })}
              options={ownerNames.map((name) => ({ value: name, label: name }))}
            />
          </Field>
          <Field label="Model" htmlFor={`${uid}-new-model`}>
            <Select
              id={`${uid}-new-model`}
              value={setup.model}
              onChange={(value) => setSetup({ ...setup, model: value as string })}
              options={MODELS.map((model) => ({ value: model, label: model }))}
            />
          </Field>
        </div>
      </Section>
      <Section title="Suggested permissions" headingLevel={3} size="sm">
        {setupStarter ? (
          <ListView
            label={`What ${setup.name.trim() || "the agent"} may do`}
            size="xs"
            items={setupStarter.permissions.map((permission) => ({
              id: permission.id,
              primary: permission.label,
              value: LEVEL[permission.level].label,
              valueIcon: LEVEL[permission.level].icon,
            }))}
          />
        ) : (
          <Empty kind="no-data" size="sm" title="No permissions yet. Set them after you create the agent." />
        )}
      </Section>
    </div>
  ) : null;

  /* ----- Page ----- */

  let body;
  if (!loading && noAgents) {
    body = (
      <Empty
        kind="first-use"
        size="lg"
        icon={Bot}
        title="No agents yet"
        description="An agent takes one job off your plate, like chasing overdue invoices. Start from a template or build your own."
        actions={
          <>
            <Button appearance="solid" mode="primary" size="sm" iconStart={Plus} onClick={() => setCreateFrom("new")}>
              New agent
            </Button>
            <Button appearance="outline" mode="neutral" size="sm" iconStart={LayoutTemplate} onClick={() => setCreateFrom("templates")}>
              Templates
            </Button>
          </>
        }
      />
    );
  } else {
    body = (
      <>
        {!loading && failing.length ? (
          <Alert
            variant="warning"
            placement="page"
            title={failing.length === 1 ? `${failing[0].name} needs attention` : `${failing.length} agents need attention`}
            action={{ label: `Open ${failing[0].name}`, appearance: "outline", onClick: () => select(failing[0].id) }}
            secondaryAction={{ label: "View runs", onClick: () => go("runs", { agentId: failing[0].id }) }}
          >
            {failing.map((agent) => (failing.length === 1 ? agent.issue : `${agent.name}: ${agent.issue}`)).join(" ")}
          </Alert>
        ) : null}
        {filters}
        {list}
      </>
    );
  }

  return (
    <div
      ref={ref}
      {...nisthaAttr("agents-list")}
      className={cx("layout-shell layout-shell--inset layout-shell--viewport", styles.shell, className)}
    >
      <div className={cx("layout-app", narrow && styles.appNarrow)}>
        {narrow ? null : (
          <AppNav
            label="App"
            workspace={workspace}
            groups={withBadge(NAV, "agents", loading ? undefined : String(agents.length))}
            active="agents"
            onNavigate={(id) => go(id as AgentsListDestination)}
            user={user}
          />
        )}
        <main
          className={cx("layout-canvas layout-canvas--sticky-header", styles.page)}
          aria-label="Agents"
          aria-busy={loading || undefined}
        >
          <div className="layout-header">
            <PageHeader title="Agents" subtitle={subtitle} actions={headerActions} />
          </div>
          <div className={cx("layout-content", styles.body)}>{body}</div>
        </main>
      </div>
      {narrow ? (
        <Drawer open={navOpen} onClose={() => setNavOpen(false)} side="left" size="sm" title={workspace.name} eyebrow="App">
          <AppNav
            label="App"
            workspace={workspace}
            groups={withBadge(NAV, "agents", loading ? undefined : String(agents.length))}
            active="agents"
            onNavigate={(id) => go(id as AgentsListDestination)}
            user={user}
            inDrawer
          />
        </Drawer>
      ) : null}
      <Drawer
        open={selected !== null && !loading}
        onClose={() => select(null)}
        side="right"
        size="md"
        fullScreenBelow="sm"
        title={selected?.name ?? "Agent"}
        eyebrow={selected ? `Agents · ${STATUS[selected.status].label}` : "Agents"}
        tone={selected?.status === "needs-attention" ? "warning" : "neutral"}
        footer={drawerFooter}
      >
        {drawerBody}
      </Drawer>
      <Drawer
        open={setup !== null && !loading}
        onClose={() => setSetup(null)}
        side="right"
        size="md"
        fullScreenBelow="sm"
        title={setup?.name.trim() || "New agent"}
        eyebrow="Agents · New agent"
        footer={
          <>
            <Button appearance="outline" mode="neutral" size="sm" onClick={() => setSetup(null)}>
              Cancel
            </Button>
            {/* The Drawer is its own view, so Create agent is its one solid primary. */}
            <Button appearance="solid" mode="primary" size="sm" iconStart={Plus} onClick={createAgent}>
              Create agent
            </Button>
          </>
        }
      >
        {setupBody}
      </Drawer>
      <Modal
        open={createFrom !== null}
        size="md"
        title="Start a new agent"
        description="Start from a Northwind billing starter, or from a blank agent."
        onClose={() => setCreateFrom(null)}
        footer={
          <Button appearance="outline" mode="neutral" size="sm" onClick={() => setCreateFrom(null)}>
            Cancel
          </Button>
        }
      >
        <ListView
          label="Starters"
          interaction="drill"
          items={createFrom === "new" ? [BLANK_STARTER, ...STARTERS] : [...STARTERS, BLANK_STARTER]}
          onOpen={startSetup}
        />
      </Modal>
      <AlertDialog
        open={pendingDelete !== null}
        tone="danger"
        title={pendingDelete ? `Delete ${pendingDelete.name}?` : "Delete agent?"}
        description="The agent stops and is removed from the workspace. Its past runs stay in Runs."
        actionLabel="Delete agent"
        actionVariant="danger"
        onCancel={() => setConfirmDelete(null)}
        onAction={deleteConfirmed}
      />
    </div>
  );
}
