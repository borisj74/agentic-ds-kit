"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import {
  ArrowRightLeft,
  Bot,
  ChevronRight,
  CircleX,
  Clock,
  Hand,
  LayoutGrid,
  Link as LinkIcon,
  LoaderCircle,
  Menu,
  Square,
  type LucideIcon,
} from "lucide-react";
import { AlertDialog } from "../AlertDialog";
import { ApprovalCard } from "../ApprovalCard";
import { Avatar } from "../Avatar";
import { Badge } from "../Badge";
import { Button } from "../Button";
import { LucideByName } from "../Button/lucideName";
import { Drawer } from "../Drawer";
import { Empty } from "../Empty";
import { IconButton } from "../IconButton";
import { PageHeader } from "../PageHeader";
import { RunLanes } from "../RunLanes";
import { subjectOf } from "../RunLanes/runLanes.logic";
import { AppNav, type AppNavGroup } from "../shared/appNav";
import { Table } from "../Table";
import type { BadgeTone } from "../Badge/Badge.types";
import type { TableColumn, TableRow } from "../Table/Table.types";
import { cx } from "../shared/cx";
import { nisthaAttr } from "../shared/inspect";
import { SAMPLE_HANDOFFS, SAMPLE_RUN, SAMPLE_RUN_AGENTS, SAMPLE_RUN_USER, SAMPLE_RUN_WORKSPACE } from "./runHandoffs.sample";
import type {
  RunHandoff,
  RunHandoffState,
  RunHandoffsAgent,
  RunHandoffsDestination,
  RunHandoffsRunStatus,
  RunHandoffsScreenProps,
} from "./RunHandoffsScreen.types";
import styles from "./RunHandoffsScreen.module.css";
import { BlurCrossfade } from "../BlurCrossfade";
import { ShimmerText } from "../ShimmerText";

export type {
  RunHandoff,
  RunHandoffDetail,
  RunHandoffState,
  RunHandoffsAgent,
  RunHandoffsDestination,
  RunHandoffsRun,
  RunHandoffsRunStatus,
  RunHandoffsScreenProps,
  RunHandoffsUser,
  RunHandoffsWorkspace,
} from "./RunHandoffsScreen.types";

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

const STATE: Record<RunHandoffState, { word: string; tone: BadgeTone; icon: LucideIcon }> = {
  "needs-you": { word: "Needs you", tone: "warning", icon: Hand },
  waiting: { word: "Waiting for you", tone: "warning", icon: Clock },
  "handed-over": { word: "Handed over", tone: "neutral", icon: ArrowRightLeft },
  "in-progress": { word: "In progress", tone: "info", icon: LoaderCircle },
  failed: { word: "Failed", tone: "danger", icon: CircleX },
};

const RUN_WORD: Record<RunHandoffsRunStatus, string> = {
  running: "Running",
  waiting: "Waiting for you",
  done: "Done",
  failed: "Failed",
  stopped: "Stopped",
};

const COLUMNS: TableColumn[] = [
  { key: "from", header: "From" },
  { key: "to", header: "To" },
  { key: "what", header: "What changed hands", emphasis: true },
  { key: "state", header: "State" },
  { key: "at", header: "At", numeric: true },
];

function Who({ agent, arrow = false }: { agent?: RunHandoffsAgent; arrow?: boolean }) {
  if (!agent) return null;
  return (
    <span className={styles.who}>
      {arrow ? <ChevronRight className={styles.arrow} size={16} aria-hidden="true" /> : null}
      {agent.person ? (
        <Avatar name={agent.name} src={agent.person.src} initials={agent.person.initials} size="xs" />
      ) : (
        <span className={styles.tile} aria-hidden="true">
          <LucideByName name={agent.icon ?? Bot} size={16} />
        </span>
      )}
      {agent.name}
    </span>
  );
}

/**
 * Screen: one multi-agent run as a whole page. An app SideNav (in a Drawer below
 * --grid-breakpoint-md), a PageHeader with Runs breadcrumbs, Copy run link and Stop run, a compact
 * ApprovalCard for the handoff that needs you, RunLanes (one lane per agent, task cards, an approval
 * gate) and a Table of handoffs with the needs-you row highlighted. Renders its own `<main>`;
 * loading and empty are built in.
 */
export function RunHandoffsScreen({
  run = SAMPLE_RUN,
  agents = SAMPLE_RUN_AGENTS,
  handoffs = SAMPLE_HANDOFFS,
  onApprove,
  onReject,
  onStop,
  onSelectTask,
  onNavigate,
  workspace = SAMPLE_RUN_WORKSPACE,
  user = SAMPLE_RUN_USER,
  loading = false,
  empty = false,
  className,
}: RunHandoffsScreenProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const narrow = useBelow("--grid-breakpoint-md", "64rem");
  const [navOpen, setNavOpen] = useState(false);
  const [confirmStop, setConfirmStop] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  // The card's own resolved row after Approve or Reject, keyed by handoff id; the app updates the data.
  const [decided, setDecided] = useState<Record<string, "approved" | "denied">>({});

  const noHandoffs = empty || handoffs.length === 0;
  const agentById = new Map(agents.map((agent) => [agent.id, agent]));
  // Empty: the lanes keep their agents and the start mark; nothing has been handed on yet.
  const tasks = noHandoffs ? run.tasks.filter((task) => task.kind === "start").map((task) => ({ ...task, next: [] })) : run.tasks;
  const steps = run.tasks.filter((task) => (task.kind ?? "task") === "task");
  const doneSteps = steps.filter((task) => task.status === "done").length;
  const live = run.status === "running" || run.status === "waiting";
  const ask = handoffs.find((handoff) => handoff.state === "needs-you");
  const runWord = RUN_WORD[run.status];
  // Waiting on an approval: say what the run waits for, like "Waiting for you to approve the deploy".
  // Outside the crossfade (a small-value box), so the line wraps as plain text on narrow screens.
  const waitsFor =
    run.status === "waiting" && ask && /^approve\s/i.test(ask.what) ? ` to approve the ${subjectOf(ask.what)}` : "";

  function approve(handoffId: string) {
    setDecided((current) => ({ ...current, [handoffId]: "approved" }));
    onApprove?.(handoffId);
  }

  function reject(handoffId: string) {
    setDecided((current) => ({ ...current, [handoffId]: "denied" }));
    onReject?.(handoffId);
  }

  function go(destination: RunHandoffsDestination) {
    setNavOpen(false);
    onNavigate?.(destination);
  }

  function select(taskId: string | null) {
    setSelected(taskId);
    onSelectTask?.(taskId);
  }

  /** The gate's handoff: the one that lists the task, needs-you first. */
  function handoffFor(taskId: string): RunHandoff | undefined {
    const listing = handoffs.filter((item) => item.taskIds?.includes(taskId));
    return listing.find((item) => item.state === "needs-you") ?? listing[0];
  }

  /** The chevron: bring the task into view in the lanes and open its popover. */
  function showInLanes(taskId: string) {
    const node = rootRef.current?.querySelector<HTMLElement>(`[data-run-node="${CSS.escape(taskId)}"]`);
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    node?.scrollIntoView({ block: "nearest", inline: "center", behavior: still ? "auto" : "smooth" });
    select(taskId);
  }

  const nav = (
    <AppNav
      label="App"
      workspace={workspace}
      groups={NAV}
      active="runs"
      onNavigate={(id) => go(id as RunHandoffsDestination)}
      user={user}
      inDrawer={narrow}
    />
  );

  const rows: TableRow[] = handoffs.map((handoff) => {
    const state = STATE[handoff.state];
    return {
      from: <Who agent={agentById.get(handoff.from)} />,
      to: <Who agent={agentById.get(handoff.to)} arrow />,
      what: handoff.what,
      state: (
        <Badge size="sm" tone={state.tone} icon={state.icon}>
          {state.word}
        </Badge>
      ),
      at: <span className={styles.at}>{handoff.at}</span>,
    };
  });

  const table = noHandoffs && !loading ? (
    <Empty
      kind="no-data"
      icon={ArrowRightLeft}
      title="No handoffs yet"
      description="Each time an agent passes work on, it shows here."
      outlined
    />
  ) : (
    <Table
      aria-label="Handoffs"
      columns={COLUMNS}
      rows={loading ? [] : rows}
      state={loading ? "loading" : undefined}
      stack
      headerDivider="none"
      rowTone={(_, index) => (handoffs[index]?.state === "needs-you" ? "highlight" : "default")}
      rowActionsAs="icons"
      rowActions={(_, index) => {
        const handoff = handoffs[index];
        const taskId = handoff?.taskIds?.[handoff.taskIds.length - 1];
        if (!handoff || !taskId) return [];
        return [
          {
            icon: ChevronRight,
            ariaLabel: `Show ${handoff.what} in the lanes`,
            appearance: "ghost",
            mode: "neutral",
            onClick: () => showInLanes(taskId),
          },
        ];
      }}
    />
  );

  // The decision first: the needs-you handoff's detail as a compact ApprovalCard. Its Approve is the
  // page's one solid primary. No card while loading, when empty, or with no detail to show.
  const decision = ask ? decided[ask.id] : undefined;
  const card =
    ask?.detail && !loading && !noHandoffs ? (
      <ApprovalCard
        variant="compact"
        title={ask.detail.title}
        description={ask.detail.description}
        action={ask.detail.action}
        denyLabel="Reject"
        status={decision ?? "pending"}
        resolvedBy={decision ? "you" : undefined}
        resolvedAt={decision ? "just now" : undefined}
        onApprove={() => approve(ask.id)}
        onDeny={() => reject(ask.id)}
      />
    ) : null;

  const page = (
    <main
      className={cx("layout-canvas layout-canvas--sticky-header", styles.page)}
      aria-label={`Run: ${run.title}`}
      aria-busy={loading || undefined}
    >
      <div className="layout-header">
        <PageHeader
          title={run.title}
          breadcrumbs={[{ label: "Runs", onClick: () => go("runs") }, { label: run.title }]}
          subtitle={
            loading ? undefined : (
              <>
                {/* The run word shimmers while it runs (kit ShimmerText) and crossfades to plain text after. */}
                <BlurCrossfade contentKey={`${run.status}|${runWord}`}>
                  {run.status === "running" ? <ShimmerText className={styles.liveWord}>{runWord}</ShimmerText> : runWord}
                </BlurCrossfade>
                {waitsFor}
                {noHandoffs ? " · Nothing handed on yet" : ` · ${doneSteps} of ${steps.length} steps done`}
              </>
            )
          }
          actions={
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
              {live && !loading ? (
                <Button appearance="outline" mode="neutral" iconStart={Square} onClick={() => setConfirmStop(true)}>
                  Stop run
                </Button>
              ) : null}
            </>
          }
          // An outline Button beside Stop run when wide; in the … menu below 40rem (PageHeader folds it).
          overflowActions={[
            {
              id: "copy",
              label: "Copy run link",
              icon: LinkIcon,
              onSelect: () => void navigator.clipboard?.writeText(window.location.href),
            },
          ]}
        />
      </div>
      <div className={cx("layout-content", styles.body)}>
        {card}
        <RunLanes
          title={`${run.title}: lanes`}
          agents={agents}
          tasks={tasks}
          loading={loading}
          selectedTaskId={selected}
          onSelectTask={select}
          onApprove={(taskId) => {
            const handoff = handoffFor(taskId);
            if (handoff) approve(handoff.id);
          }}
          onReject={(taskId) => {
            const handoff = handoffFor(taskId);
            if (handoff) reject(handoff.id);
          }}
        />
        {table}
      </div>
      <AlertDialog
        open={confirmStop}
        title="Stop this run?"
        description="Every agent stops where it is. Finished work stays; planned steps don't run."
        actionLabel="Stop run"
        actionVariant="danger"
        onCancel={() => setConfirmStop(false)}
        onAction={() => {
          setConfirmStop(false);
          onStop?.();
        }}
      />
    </main>
  );

  return (
    <div
      ref={rootRef}
      {...nisthaAttr("run-handoffs")}
      className={cx("layout-shell layout-shell--inset layout-shell--viewport", styles.shell, className)}
    >
      <div className={cx("layout-app", narrow && styles.appNarrow)}>
        {narrow ? null : nav}
        {page}
      </div>
      {narrow ? (
        <Drawer open={navOpen} onClose={() => setNavOpen(false)} side="left" size="sm" title={workspace.name} eyebrow="App">
          {nav}
        </Drawer>
      ) : null}
    </div>
  );
}
