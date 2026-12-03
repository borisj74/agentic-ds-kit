"use client";

import { useId, useLayoutEffect, useState } from "react";
import { ChevronDown, ChevronRight, Circle, CircleCheck, CirclePause, CircleX, LoaderCircle, Network } from "lucide-react";
import { ICON_STROKE } from "../../lib/icon";
import { Badge } from "../Badge";
import { Button } from "../Button";
import { Empty } from "../Empty";
import { Skeleton } from "../Skeleton";
import { cx } from "../shared/cx";
import type { AgentTreeNode, AgentTreeProps, AgentTreeStatus } from "./AgentTree.types";
import styles from "./AgentTree.module.css";
import { nisthaAttr } from "../shared/inspect";
import { TravelDot, useReducedMotion, type TravelPoint } from "../shared/travel";
import { hasStarted, onRunningPath, runningPaths } from "./agentTree.logic";

export type { AgentTreeProps, AgentTreeNode, AgentTreeStatus } from "./AgentTree.types";

const STATUS_TEXT: Record<AgentTreeStatus, string> = {
  queued: "Queued",
  running: "Running",
  waiting: "Waiting for you",
  done: "Done",
  failed: "Failed",
};

const STATUS_ICON = {
  queued: Circle,
  running: LoaderCircle,
  waiting: CirclePause,
  done: CircleCheck,
  failed: CircleX,
} as const;

function costOf(node: AgentTreeNode): number {
  if (node.cost !== undefined) return node.cost;
  return (node.children ?? []).reduce((sum, child) => sum + costOf(child), 0);
}

function count(node: AgentTreeNode): number {
  return (node.children ?? []).reduce((sum, child) => sum + 1 + count(child), 0);
}

function allDone(node: AgentTreeNode): boolean {
  return node.status === "done" && (node.children ?? []).every(allDone);
}

interface RowContext {
  folded: Set<string>;
  toggle?: (id: string) => void;
  onApprove?: (id: string) => void;
  onRetry?: (id: string) => void;
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  currency: string;
  /** Ids on a running path: their connectors take the running tint. */
  active: Set<string>;
}

/** Where `node` sits inside `stop`, in layout px: transforms (draw-in, entry) are left out. */
function offsetIn(node: HTMLElement, stop: HTMLElement): [number, number] | null {
  let x = 0;
  let y = 0;
  let current: HTMLElement | null = node;
  while (current && current !== stop) {
    x += current.offsetLeft;
    y += current.offsetTop;
    const parent = current.offsetParent as HTMLElement | null;
    if (parent && parent !== stop) {
      x += parent.clientLeft;
      y += parent.clientTop;
    }
    current = parent;
  }
  return current === stop ? [x, y] : null;
}

/**
 * The dot's route for one running path, read from the drawn connectors: from the top of the root's
 * group down each rail and along each branch tick, ending at the running node's tick.
 */
function routeOf(body: HTMLElement, path: string[]): TravelPoint[] | null {
  const find = (attr: string, id: string) => body.querySelector<HTMLElement>(`[${attr}="${CSS.escape(id)}"]`);
  const group = find("data-tree-group-of", path[0]);
  const start = group && offsetIn(group, body);
  if (!start) return null;
  const points: TravelPoint[] = [];
  for (let index = 1; index < path.length; index += 1) {
    const rail = find("data-tree-rail-of", path[index]);
    const tick = find("data-tree-tick-of", path[index]);
    const railAt = rail && offsetIn(rail, body);
    const tickAt = tick && offsetIn(tick, body);
    if (!rail || !tick || !railAt || !tickAt) return null;
    const x = railAt[0] + rail.offsetWidth / 2;
    const y = tickAt[1] + tick.offsetHeight / 2;
    if (index === 1) points.push([x, start[1]]);
    points.push([x, y]);
    const next = path[index + 1] ? find("data-tree-rail-of", path[index + 1]) : null;
    const nextAt = next && offsetIn(next, body);
    points.push(next && nextAt ? [nextAt[0] + next.offsetWidth / 2, y] : [tickAt[0] + tick.offsetWidth, y]);
  }
  return points.length > 1 ? points : null;
}

/** One soft dot per running path, looping toward the running node. None under reduced motion. */
// body is state, not a ref: a child's layout effect runs before its parent's ref is set.
function RunningDots({ root, folded, body }: { root: AgentTreeNode; folded: Set<string>; body: HTMLDivElement | null }) {
  const reduced = useReducedMotion();
  // Routes are kept with the paths they were measured for, so stale ones never show.
  const [measured, setMeasured] = useState<{ for: string; routes: { key: string; points: TravelPoint[] }[] }>({ for: "", routes: [] });
  const paths = reduced ? [] : runningPaths(root, folded);
  const pathsKey = paths.map((path) => path.join(">")).join("|");

  useLayoutEffect(() => {
    if (!body || !pathsKey) return undefined;
    const measure = () => {
      setMeasured({
        for: pathsKey,
        routes: pathsKey.split("|").flatMap((key) => {
          const points = routeOf(body, key.split(">"));
          return points ? [{ key, points }] : [];
        }),
      });
    };
    measure();
    if (typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(body);
    return () => observer.disconnect();
  }, [pathsKey, body]);

  const routes = measured.for === pathsKey ? measured.routes : [];
  if (!routes.length) return null;
  return (
    <svg className={styles.dots} aria-hidden="true" focusable="false">
      {routes.map((route) => (
        <TravelDot key={route.key} className={styles.dot} points={route.points} />
      ))}
    </svg>
  );
}

function Row({ node, depth, ctx, root, last }: { node: AgentTreeNode; depth: number; ctx: RowContext; root?: boolean; last?: boolean }) {
  const groupId = useId();
  const hasChildren = (node.children?.length ?? 0) > 0;
  const isFolded = ctx.folded.has(node.id);
  // The root shows the orchestrator mark until the whole tree is done, then the check.
  const Icon = root && !allDone(node) ? Network : STATUS_ICON[node.status];
  const rolled = hasChildren && node.cost === undefined;
  const cost = costOf(node);
  const Chevron = isFolded ? ChevronRight : ChevronDown;
  // Connector to the parent: a rail down from the parent and a branch tick in. It draws in once the step starts.
  const drawn = hasStarted(node) && styles.drawn;
  const tint = ctx.active.has(node.id) && styles.onPath;

  return (
    <li className={styles.item} style={{ ["--tree-depth" as string]: depth }}>
      {/* A middle child's rail runs the whole item, so it carries on past this child's own branches to the next sibling. */}
      {!root && !last ? <span className={cx(styles.rail, styles.railThrough, drawn)} aria-hidden="true" /> : null}
      <div
        data-tree-node={node.id}
        className={cx(
          styles.row,
          styles[node.status],
          hasChildren && styles.branch,
          root && styles.root,
          ctx.selectedId === node.id && styles.selected,
          hasChildren && !root && isFolded && styles.folded,
          (node.status === "waiting" || node.status === "failed") && !hasChildren && styles.flagged,
        )}
      >
        <div className={styles.main}>
          {!root ? (
            <>
              <span className={cx(styles.rail, styles.railIn, drawn, tint)} data-tree-rail-of={node.id} aria-hidden="true" />
              <span className={cx(styles.tick, hasChildren && styles.tickBranch, drawn, tint)} data-tree-tick-of={node.id} aria-hidden="true" />
            </>
          ) : null}
          <span className={styles.toggleSlot}>
            {hasChildren && !root && ctx.toggle ? (
              <button
                type="button"
                className={styles.toggle}
                aria-expanded={!isFolded}
                aria-controls={groupId}
                aria-label={`${isFolded ? "Show" : "Hide"} ${node.name}`}
                onClick={() => ctx.toggle?.(node.id)}
              >
                <Chevron size={16} strokeWidth={ICON_STROKE} aria-hidden="true" />
              </button>
            ) : null}
          </span>
          <Icon size={16} strokeWidth={ICON_STROKE} className={styles.icon} aria-hidden="true" />
          {ctx.onSelect ? (
            <button
              type="button"
              className={cx(styles.name, styles.select)}
              aria-pressed={ctx.selectedId === node.id}
              aria-label={`${node.name}, ${STATUS_TEXT[node.status]}`}
              onClick={() => ctx.onSelect?.(node.id)}
            >
              {node.name}
            </button>
          ) : (
            <span className={styles.name}>{node.name}</span>
          )}
          {hasChildren && isFolded ? <span className={styles.foldedCount}>{count(node)} agents</span> : null}
        </div>
        <span className={styles.status}>{STATUS_TEXT[node.status]}</span>
        <span className={styles.time}>{node.elapsed ?? ""}</span>
        <span className={styles.cost}>
          {rolled ? <span aria-label="total">Σ </span> : null}
          {ctx.currency}
          {cost.toFixed(2)}
        </span>
        {!hasChildren && (node.note || (node.status === "waiting" && ctx.onApprove) || (node.status === "failed" && ctx.onRetry)) ? (
          <div className={styles.noteRow}>
            <span className={styles.note}>{node.note}</span>
            {node.status === "waiting" && ctx.onApprove ? (
              <Button size="sm" appearance="ghost" mode="neutral" iconStart="Check" onClick={() => ctx.onApprove?.(node.id)} aria-label={`Approve ${node.name}`}>
                Approve
              </Button>
            ) : null}
            {node.status === "failed" && ctx.onRetry ? (
              <Button size="sm" appearance="ghost" mode="danger" iconStart="RotateCcw" onClick={() => ctx.onRetry?.(node.id)} aria-label={`Retry ${node.name}`}>
                Retry
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>
      {hasChildren && !isFolded ? (
        <ul id={groupId} className={styles.group} data-tree-group-of={node.id}>
          {node.children?.map((child, index, all) => (
            <Row key={child.id} node={child} depth={depth + 1} ctx={ctx} last={index === all.length - 1} />
          ))}
        </ul>
      ) : null}
    </li>
  );
}

/** An orchestrator and its sub-agents. Every node shows status, time and cost; branch costs roll up. */
export function AgentTree({
  root,
  label = "Orchestrator",
  folded = [],
  onFoldedChange,
  onApprove,
  onRetry,
  selectedId,
  onSelect,
  currency = "$",
  loading = false,
  className,
  ref,
  ...rest
}: AgentTreeProps) {
  const labelId = useId();
  const foldedSet = new Set(folded);
  const [body, setBody] = useState<HTMLDivElement | null>(null);
  const ctx: RowContext = {
    folded: foldedSet,
    toggle: onFoldedChange
      ? (id) => onFoldedChange(foldedSet.has(id) ? folded.filter((item) => item !== id) : [...folded, id])
      : undefined,
    onApprove,
    onRetry,
    selectedId,
    onSelect,
    currency,
    active: root ? onRunningPath(runningPaths(root, foldedSet)) : new Set(),
  };

  return (
    <section {...rest} {...nisthaAttr("agenttree", rest)} ref={ref} className={cx(styles.tree, className)} aria-labelledby={labelId} aria-busy={loading || undefined}>
      <header className={styles.head}>
        <span id={labelId} className={styles.label}>
          {label}
        </span>
        {root && allDone(root) ? (
          <Badge tone="success" size="sm">
            All complete
          </Badge>
        ) : root ? (
          <span className={styles.columns} aria-hidden="true">
            <span>status</span>
            <span className={styles.end}>time</span>
            <span className={styles.end}>cost</span>
          </span>
        ) : null}
      </header>
      {loading ? (
        <div className={styles.loading}>
          {[0, 1, 2, 2, 1].map((depth, row) => (
            <div key={row} className={styles.skeletonRow} style={{ ["--tree-depth" as string]: depth }}>
              <Skeleton shape="circle" width="var(--space-4)" />
              <Skeleton size="sm" width={["40%", "28%", "40%", "32%", "30%"][row]} />
            </div>
          ))}
        </div>
      ) : root ? (
        <div ref={setBody} className={styles.body}>
          <ul className={styles.list}>
            <Row node={root} depth={0} ctx={ctx} root />
          </ul>
          <RunningDots root={root} folded={foldedSet} body={body} />
        </div>
      ) : (
        <Empty icon="Network" title="No sub-agents yet" description="The orchestrator hasn't started any sub-agents. The tree grows here as it does." />
      )}
    </section>
  );
}
