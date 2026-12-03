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
import { msOf, TravelDot, useReducedMotion } from "../shared/travel";
import { hasStarted, landingRouteOf, landsOn, linkPaths, onRunningPath, routeOf, runningPaths, type TreeLink } from "./agentTree.logic";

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
}

/** Where `node` sits inside `stop`, in layout px: transforms (entry motion) are left out. */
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

/** A length custom property on `node` in px (tokens are px; rem is turned into px). */
function lengthOf(node: HTMLElement, name: string): number {
  const raw = getComputedStyle(node).getPropertyValue(name).trim();
  const value = parseFloat(raw);
  if (Number.isNaN(value)) return 0;
  if (raw.endsWith("rem")) return value * (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16);
  return value;
}

/**
 * Every open child's link, read from the rendered rows. A rail starts at the bottom of the parent's
 * chevron (or root icon) box, so it meets the mark. A branch runs to a step inside a child's chevron
 * box (the glyph's arms start there), or to half a step before a leaf's icon.
 */
function measureLinks(body: HTMLElement, root: AgentTreeNode, folded: Set<string>): Map<string, TreeLink> {
  const find = (attr: string, id: string) => body.querySelector<HTMLElement>(`[${attr}="${CSS.escape(id)}"]`);
  const gap = lengthOf(body, "--space-1");
  const links = new Map<string, TreeLink>();
  const centreX = (node: HTMLElement | null) => {
    const at = node && offsetIn(node, body);
    return node && at ? at[0] + node.offsetWidth / 2 : null;
  };
  const walk = (node: AgentTreeNode, isRoot: boolean) => {
    const children = node.children ?? [];
    if (!children.length || (!isRoot && folded.has(node.id))) return;
    const own = find("data-tree-anchor", node.id);
    const ownAt = own && offsetIn(own, body);
    const x = isRoot ? centreX(own) : centreX(find("data-tree-toggle", node.id));
    if (!own || !ownAt || x === null) return;
    const top = ownAt[1] + own.offsetWidth / 2;
    for (const child of children) {
      const anchor = find("data-tree-anchor", child.id);
      const toggle = find("data-tree-toggle", child.id);
      const anchorAt = anchor && offsetIn(anchor, body);
      const toggleAt = toggle && offsetIn(toggle, body);
      if (!anchorAt || !toggleAt) continue;
      const branch = (child.children?.length ?? 0) > 0;
      links.set(child.id, {
        id: child.id,
        x,
        top,
        y: anchorAt[1],
        end: branch ? toggleAt[0] + gap : anchorAt[0] - gap / 2,
        icon: anchorAt[0] + anchor.offsetWidth / 2,
      });
      walk(child, false);
    }
  };
  walk(root, true);
  return links;
}

/**
 * Connectors, drawn in one svg over the rows from measured positions. Each child's rail drops from its
 * parent, turns on a rounded corner (--radius-lg) and runs in. It draws in (stroke-dashoffset) once
 * the step starts. A running path draws a soft tint along itself and carries a travelling dot.
 */
// body is state, not a ref: a child's layout effect runs before its parent's ref is set.
function Connectors({ root, folded, body }: { root: AgentTreeNode; folded: Set<string>; body: HTMLDivElement | null }) {
  const reduced = useReducedMotion();
  const [measured, setMeasured] = useState<{ links: Map<string, TreeLink>; radius: number; stagger: number }>({ links: new Map(), radius: 0, stagger: 0 });
  const foldedKey = [...folded].sort().join("|");

  useLayoutEffect(() => {
    if (!body) return undefined;
    const measure = () =>
      setMeasured({ links: measureLinks(body, root, folded), radius: lengthOf(body, "--radius-lg"), stagger: msOf(body, "--motion-duration-150") });
    measure();
    if (typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(body);
    return () => observer.disconnect();
    // folded is rebuilt every render; foldedKey stands for it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [body, root, foldedKey]);

  const { links, radius, stagger } = measured;
  if (!links.size) return null;
  const paths = runningPaths(root, folded);
  const active = onRunningPath(paths);
  const nodes = new Map<string, AgentTreeNode>();
  const index = (node: AgentTreeNode) => {
    nodes.set(node.id, node);
    node.children?.forEach(index);
  };
  index(root);
  // Dots start one --motion-duration-150 apart, in tree order, so they don't move in step.
  const order = new Map([...links.keys()].map((id, at) => [id, at]));

  return (
    <svg className={styles.connectors} aria-hidden="true" focusable="false">
      {[...links.values()].map((link) => {
        const node = nodes.get(link.id);
        const d = linkPaths(link, radius);
        const drawn = node && hasStarted(node) && styles.connectorDrawn;
        return (
          <g key={link.id}>
            <path className={cx(styles.connectorLine, styles.connectorRail, drawn)} d={d.rail} pathLength={1} />
            <path className={cx(styles.connectorLine, styles.connectorBranch, drawn)} d={d.branch} pathLength={1} />
            <path className={cx(styles.connectorLine, styles.connectorTint, active.has(link.id) && styles.connectorOnPath)} d={d.whole} pathLength={1} />
          </g>
        );
      })}
      {reduced ? null : (
        <>
          {/* Running paths: a dot loops from the root to each running leaf. */}
          {paths.map((path) => {
            const points = routeOf(path, links, radius);
            const target = path[path.length - 1];
            return points.length ? (
              <TravelDot key={path.join(">")} className={styles.connectorDot} points={points} delay={order.get(target)! * stagger} />
            ) : null;
          })}
          {/* Finished or stopped steps: one trip down the link that lands on the icon; a done check then draws in. */}
          {[...links.values()].map((link) => {
            const node = nodes.get(link.id);
            if (!node || !landsOn(node) || !body) return null;
            const icon = () => body.querySelector(`[data-tree-node="${CSS.escape(link.id)}"] .${styles.icon}`);
            const done = node.status === "done";
            return (
              <TravelDot
                key={`${link.id}:land`}
                className={styles.connectorDot}
                points={landingRouteOf(link, radius)}
                once
                playKey={node.status}
                delay={order.get(link.id)! * stagger}
                onStart={done ? () => icon()?.classList.add(styles.checkWait) : undefined}
                onLand={done ? () => icon()?.classList.replace(styles.checkWait, styles.checkDraw) : undefined}
                onStop={done ? () => icon()?.classList.remove(styles.checkWait, styles.checkDraw) : undefined}
              />
            );
          })}
        </>
      )}
    </svg>
  );
}

function Row({ node, depth, ctx, root }: { node: AgentTreeNode; depth: number; ctx: RowContext; root?: boolean }) {
  const groupId = useId();
  const hasChildren = (node.children?.length ?? 0) > 0;
  const isFolded = ctx.folded.has(node.id);
  // The root shows the orchestrator mark until the whole tree is done, then the check.
  const Icon = root && !allDone(node) ? Network : STATUS_ICON[node.status];
  const rolled = hasChildren && node.cost === undefined;
  const cost = costOf(node);
  const Chevron = isFolded ? ChevronRight : ChevronDown;

  return (
    <li className={styles.item} style={{ ["--tree-depth" as string]: depth }}>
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
          {/* Connector anchors: the icon's box on the row's centre line, and the chevron slot. */}
          <span className={styles.anchor} data-tree-anchor={node.id} aria-hidden="true" />
          <span className={styles.toggleSlot} data-tree-toggle={node.id}>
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
        <ul id={groupId} className={styles.group}>
          {node.children?.map((child) => (
            <Row key={child.id} node={child} depth={depth + 1} ctx={ctx} />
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
          <Connectors root={root} folded={foldedSet} body={body} />
        </div>
      ) : (
        <Empty icon="Network" title="No sub-agents yet" description="The orchestrator hasn't started any sub-agents. The tree grows here as it does." />
      )}
    </section>
  );
}
