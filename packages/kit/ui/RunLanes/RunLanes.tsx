"use client";

import { useCallback, useId, useLayoutEffect, useRef, useState } from "react";
import { Bot, CircleCheck, CircleDashed, CircleX, Hand, LoaderCircle, type LucideIcon } from "lucide-react";
import { Avatar } from "../Avatar";
import { Badge } from "../Badge";
import { Button } from "../Button";
import { LucideByName } from "../Button/lucideName";
import { Divider } from "../Divider";
import { Popover } from "../Popover";
import { Skeleton } from "../Skeleton";
import type { BadgeTone } from "../Badge/Badge.types";
import { AgentStatusIcon, toAgentStatus } from "../shared/agentStatus";
import { cx } from "../shared/cx";
import { nisthaAttr } from "../shared/inspect";
import { msOf, TravelDot, useReducedMotion, type TravelPoint } from "../shared/travel";
import {
  RUN_LANES_STATUS_WORD,
  columnsOf,
  edgeToneOf,
  elbowPath,
  incomingOf,
  subjectOf,
  type RunLanesEdgeTone,
} from "./runLanes.logic";
import type { RunLanesAgent, RunLanesProps, RunLanesTask, RunLanesTaskStatus } from "./RunLanes.types";
import styles from "./RunLanes.module.css";
import motion from "../shared/motion.module.css";

export type {
  RunLanesAgent,
  RunLanesProps,
  RunLanesTask,
  RunLanesTaskKind,
  RunLanesTaskStatus,
} from "./RunLanes.types";

const STATUS_BADGE: Record<RunLanesTaskStatus, { tone: BadgeTone; icon: LucideIcon }> = {
  done: { tone: "success", icon: CircleCheck },
  running: { tone: "info", icon: LoaderCircle },
  failed: { tone: "danger", icon: CircleX },
  pending: { tone: "neutral", icon: CircleDashed },
  waiting: { tone: "warning", icon: Hand },
};

interface Edge {
  id: string;
  d: string;
  tone: RunLanesEdgeTone;
  /** Source dot and arrow tip. */
  from: [number, number];
  to: [number, number];
  /** The elbow's corners, for the travelling dot on a handoff into running work. */
  route: TravelPoint[];
  /** The target step: its status picks the dot, and a landing dot rests on its status icon. */
  target: { id: string; status: RunLanesTaskStatus; icon: TravelPoint | null };
}

/** A length custom property on `node` in px (tokens are px; rem is turned into px). */
function lengthOf(node: HTMLElement, name: string): number {
  const raw = getComputedStyle(node).getPropertyValue(name).trim();
  const value = parseFloat(raw);
  if (Number.isNaN(value)) return 0;
  if (raw.endsWith("rem")) return value * (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16);
  return value;
}

function AgentMark({ agent, size = "md" }: { agent: RunLanesAgent; size?: "sm" | "md" }) {
  if (agent.person) {
    return <Avatar name={agent.name} src={agent.person.src} initials={agent.person.initials} size={size === "sm" ? "xs" : "sm"} />;
  }
  return (
    <span className={cx(styles.tile, size === "sm" && styles.tileSm)} aria-hidden="true">
      <LucideByName name={agent.icon ?? Bot} size={16} />
    </span>
  );
}

function People({ agents }: { agents: RunLanesAgent[] }) {
  if (!agents.length) return <span className={styles.muted}>—</span>;
  return (
    <span className={styles.people}>
      {agents.map((agent) => (
        <span key={agent.id} className={styles.person}>
          <AgentMark agent={agent} size="sm" />
          {agent.name}
        </span>
      ))}
    </span>
  );
}

/**
 * The dot on one handoff. Into running work it loops; into a step that finished or stopped it makes
 * one trip that lands on the step's status icon, and a done check then draws in. Planned work has none.
 */
function EdgeDot({ edge, delay, board }: { edge: Edge; delay: number; board: () => HTMLElement | null }) {
  const { status, id, icon } = edge.target;
  if (status === "pending") return null;
  if (status === "running") return <TravelDot className={styles.travelDot} points={edge.route} delay={delay} />;
  const check = () => (status === "done" ? board()?.querySelector(`[data-run-node="${CSS.escape(id)}"] > svg`) : null);
  return (
    <TravelDot
      className={styles.travelDot}
      points={icon ? [...edge.route, icon] : edge.route}
      once
      playKey={status}
      delay={delay}
      onStart={() => check()?.classList.add(motion.strokeWait)}
      onLand={() => check()?.classList.replace(motion.strokeWait, motion.strokeDraw)}
      onStop={() => check()?.classList.remove(motion.strokeWait, motion.strokeDraw)}
    />
  );
}

/**
 * One multi-agent run as swimlanes: one lane per agent, task cards in step columns, elbow
 * connectors for every handoff, an approval gate, and a kit Popover per card.
 */
export function RunLanes({
  agents,
  tasks,
  selectedTaskId,
  onSelectTask,
  onApprove,
  onReject,
  loading = false,
  title = "Run lanes",
  className,
  ref,
  ...rest
}: RunLanesProps) {
  const uid = useId();
  const titleId = `${uid}-title`;
  const boardRef = useRef<HTMLDivElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState<Edge[]>([]);
  const [stagger, setStagger] = useState(0);
  const getBoard = useCallback(() => boardRef.current, []);
  const [size, setSize] = useState<[number, number]>([0, 0]);
  const [uncontrolled, setUncontrolled] = useState<string | null>(null);
  const selected = selectedTaskId !== undefined ? selectedTaskId : uncontrolled;
  const reduced = useReducedMotion();

  const select = useCallback(
    (id: string | null) => {
      if (selectedTaskId === undefined) setUncontrolled(id);
      onSelectTask?.(id);
    },
    [selectedTaskId, onSelectTask],
  );

  const columns = columnsOf(tasks);
  const columnCount = Math.max(1, ...[...columns.values()].map((value) => value + 1));
  const agentById = new Map(agents.map((agent) => [agent.id, agent]));
  const taskById = new Map(tasks.map((task) => [task.id, task]));

  // Connectors follow the rendered cards: measured after layout and again on every resize.
  const measure = useCallback(() => {
    const board = boardRef.current;
    if (!board) return;
    const box = board.getBoundingClientRect();
    const bend = lengthOf(board, "--run-bend");
    const radius = lengthOf(board, "--run-turn");
    const node = (id: string) => board.querySelector<HTMLElement>(`[data-run-node="${CSS.escape(id)}"]`)?.getBoundingClientRect();
    // A card's status icon centre, for a landing dot; gates and start / end marks have none.
    const iconAt = (id: string, frame: DOMRect): TravelPoint | null => {
      const icon = board.querySelector(`[data-run-node="${CSS.escape(id)}"] > svg`)?.getBoundingClientRect();
      return icon ? [icon.left + icon.width / 2 - frame.left, icon.top + icon.height / 2 - frame.top] : null;
    };
    const next: Edge[] = [];
    for (const task of tasks) {
      const a = node(task.id);
      if (!a) continue;
      for (const targetId of task.next ?? []) {
        const target = taskById.get(targetId);
        const b = node(targetId);
        if (!target || !b) continue;
        const x1 = a.right - box.left;
        const y1 = a.top + a.height / 2 - box.top;
        const x2 = b.left - box.left;
        const y2 = b.top + b.height / 2 - box.top;
        const turn = Math.max(x1, Math.min(x2 - bend, x2));
        next.push({
          id: `${task.id}->${targetId}`,
          d: elbowPath(x1, y1, x2, y2, x2 - bend, radius),
          tone: edgeToneOf(target),
          from: [x1, y1],
          to: [x2, y2],
          route: Math.abs(y2 - y1) < 1 ? [[x1, y1], [x2, y2]] : [[x1, y1], [turn, y1], [turn, y2], [x2, y2]],
          target: { id: targetId, status: target.status, icon: iconAt(targetId, box) },
        });
      }
    }
    setEdges(next);
    setStagger(msOf(board, "--motion-duration-150"));
    setSize([board.scrollWidth, board.scrollHeight]);
    // taskById is rebuilt from tasks on every render; tasks is the real input.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tasks]);

  useLayoutEffect(() => {
    if (loading) return undefined;
    measure();
    const board = boardRef.current;
    if (!board || typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver(() => measure());
    observer.observe(board);
    return () => observer.disconnect();
  }, [measure, loading, agents]);

  // data-scrolled on the scroller once it leaves the start edge (RTL scrolls negative), for the pinned
  // column's end border. Set on the element, not in state, so scrolling never re-renders.
  useLayoutEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return undefined;
    const sync = () => scroller.toggleAttribute("data-scrolled", Math.abs(scroller.scrollLeft) > 0);
    sync();
    scroller.addEventListener("scroll", sync, { passive: true });
    return () => scroller.removeEventListener("scroll", sync);
  }, []);

  function renderTask(task: RunLanesTask) {
    const kind = task.kind ?? "task";
    const word = RUN_LANES_STATUS_WORD[task.status];
    if (kind === "start" || kind === "end") {
      return (
        <>
          <span
            data-run-node={task.id}
            className={cx(styles.terminal, kind === "end" && styles.terminalEnd, task.status === "pending" && styles.terminalPending)}
            aria-hidden="true"
          />
          <span className={styles.srOnly}>
            {kind === "start" ? "Run start" : "Run end"}, {word}
          </span>
        </>
      );
    }

    const agent = agentById.get(task.agentId);
    const from = [...new Set(incomingOf(tasks, task.id).map((item) => item.agentId))]
      .map((id) => agentById.get(id))
      .filter((item): item is RunLanesAgent => Boolean(item));
    const to = [
      ...new Set(
        (task.next ?? [])
          .map((id) => taskById.get(id))
          .filter((item): item is RunLanesTask => Boolean(item) && item?.kind !== "end")
          .map((item) => item.agentId),
      ),
    ]
      .map((id) => agentById.get(id))
      .filter((item): item is RunLanesAgent => Boolean(item));
    const open = selected === task.id;
    const waiting = task.status === "waiting";
    const subjectId = `${uid}-${task.id}-subject`;
    const approveId = `${uid}-${task.id}-approve`;
    const rejectId = `${uid}-${task.id}-reject`;
    const badge = STATUS_BADGE[task.status];
    const label = `${task.title}, ${word}${task.duration ? `, ${task.duration}` : ""}`;

    const trigger =
      kind === "gate" ? (
        <button
          type="button"
          data-run-node={task.id}
          className={cx(styles.gate, styles[task.status])}
          aria-label={`Approval: ${label}`}
        >
          <span className={styles.diamond} aria-hidden="true" />
          <span className={styles.gateLabel} aria-hidden="true">
            {waiting ? <Hand size={12} className={styles.metaIcon} aria-hidden="true" /> : null}
            {task.title}
          </span>
        </button>
      ) : (
        <button type="button" data-run-node={task.id} className={cx(styles.card, styles[task.status])} aria-label={label}>
          <AgentStatusIcon status={toAgentStatus(task.status)} size={12} className={styles.metaIcon} />
          <span className={styles.cardText}>{task.title}</span>
        </button>
      );

    return (
      <Popover
        trigger={trigger}
        label={task.title}
        title={task.title}
        open={open}
        onOpenChange={(next) => select(next ? task.id : null)}
        footer={
          waiting ? (
            <>
              <Button
                id={rejectId}
                size="sm"
                appearance="ghost"
                mode="neutral"
                aria-labelledby={`${rejectId} ${subjectId}`}
                onClick={() => {
                  select(null);
                  onReject?.(task.id);
                }}
              >
                Reject
              </Button>
              <Button
                id={approveId}
                size="sm"
                appearance="outline"
                mode="neutral"
                aria-labelledby={`${approveId} ${subjectId}`}
                onClick={() => {
                  select(null);
                  onApprove?.(task.id);
                }}
              >
                Approve
              </Button>
            </>
          ) : undefined
        }
      >
        <div className={styles.pop}>
          <div className={styles.popBadges}>
            <Badge size="sm" tone="neutral">
              {kind === "gate" ? "Approval" : "Task"}
            </Badge>
            <Badge size="sm" tone={badge.tone} icon={badge.icon}>
              {word}
            </Badge>
            {task.duration ? <span className={styles.duration}>{task.duration}</span> : null}
          </div>
          {agent ? (
            <p className={styles.popAgent}>
              <AgentMark agent={agent} size="sm" />
              <span>
                <span className={styles.strong}>{agent.name}</span>
                {agent.role ? ` · ${agent.role}` : null}
              </span>
            </p>
          ) : null}
          {task.description ? <p className={styles.popText}>{task.description}</p> : null}
          <Divider />
          <dl className={styles.fromTo}>
            <div className={styles.fromToRow}>
              <dt>From</dt>
              <dd>
                <People agents={from} />
              </dd>
            </div>
            <div className={styles.fromToRow}>
              <dt>To</dt>
              <dd>
                <People agents={to} />
              </dd>
            </div>
          </dl>
          {waiting ? (
            <span id={subjectId} className={styles.srOnly}>
              {subjectOf(task.title)}
            </span>
          ) : null}
        </div>
      </Popover>
    );
  }

  const lanes = loading ? (
    <ol className={styles.lanes}>
      {(agents.length ? agents : Array.from({ length: 5 }, (_, index) => ({ id: `loading-${index}`, name: "" }))).map((agent, index) => (
        <li key={agent.id} className={styles.lane}>
          <div className={styles.agent}>
            <Skeleton shape="circle" size="sm" label="" />
            <Skeleton width="60%" label={index === 0 ? "Loading run lanes" : ""} />
          </div>
          <div className={styles.cell} style={{ gridColumn: index + 2 }}>
            <Skeleton shape="rect" height="var(--run-card-h)" label="" />
          </div>
        </li>
      ))}
    </ol>
  ) : (
    <ol className={styles.lanes}>
      {agents.map((agent) => {
        const own = tasks.filter((task) => task.agentId === agent.id);
        return (
          <li key={agent.id} className={styles.lane}>
            <div className={styles.agent}>
              <AgentMark agent={agent} />
              <span className={styles.agentText}>
                <span className={styles.agentName}>{agent.name}</span>
                {agent.role ? <span className={styles.agentRole}>{agent.role}</span> : null}
              </span>
            </div>
            <ul className={styles.cells} role="list" aria-label={`${agent.name} tasks`}>
              {own.length ? (
                own.map((task) => (
                  <li key={task.id} className={styles.cell} style={{ gridColumn: (columns.get(task.id) ?? 0) + 2 }}>
                    {renderTask(task)}
                  </li>
                ))
              ) : (
                <li className={styles.srOnly}>No tasks yet</li>
              )}
            </ul>
          </li>
        );
      })}
    </ol>
  );

  return (
    <section
      {...rest}
      {...nisthaAttr("runlanes", rest)}
      ref={ref}
      className={cx(styles.root, className)}
      aria-labelledby={titleId}
      aria-busy={loading || undefined}
    >
      <h2 id={titleId} className={styles.srOnly}>
        {title}
      </h2>
      {/* The board scrolls sideways when the run is wider than the space; the region takes focus so keys can scroll it. */}
      <div ref={scrollerRef} className={styles.scroller} role="region" aria-label={`${title}, scrolls sideways`} tabIndex={0}>
        <div ref={boardRef} className={styles.board} style={{ ["--run-cols" as string]: loading ? 6 : columnCount }}>
          {loading ? null : (
            <svg className={styles.connectors} width={size[0]} height={size[1]} aria-hidden="true" focusable="false">
              {edges.map((edge, index) => (
                <g key={edge.id} className={styles[edge.tone]}>
                  {/* Started work draws in (stroke-dashoffset on a unit pathLength); planned work keeps its dashes. */}
                  <path className={styles.edge} d={edge.d} pathLength={edge.tone === "planned" ? undefined : 1} />
                  <path className={styles.edgeTint} d={edge.d} pathLength={1} />
                  <path
                    className={styles.edgeTip}
                    d={`M ${edge.to[0] - 6} ${edge.to[1] - 4} L ${edge.to[0]} ${edge.to[1]} L ${edge.to[0] - 6} ${edge.to[1] + 4} Z`}
                  />
                  {reduced ? null : <EdgeDot edge={edge} delay={index * stagger} board={getBoard} />}
                </g>
              ))}
            </svg>
          )}
          {lanes}
        </div>
      </div>
    </section>
  );
}
