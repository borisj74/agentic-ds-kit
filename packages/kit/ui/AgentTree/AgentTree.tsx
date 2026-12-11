"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { ChevronDown, ChevronRight, Circle, CircleCheck, CirclePause, CircleX, LoaderCircle, Network } from "lucide-react";
import { ICON_STROKE } from "../../lib/icon";
import { Badge } from "../Badge";
import { Button } from "../Button";
import { Empty } from "../Empty";
import { Skeleton } from "../Skeleton";
import { cx } from "../shared/cx";
import type { AgentTreeNode, AgentTreeProps, AgentTreeStatus } from "./AgentTree.types";
import styles from "./AgentTree.module.css";
import motion from "../shared/motion.module.css";
import { BlurCrossfade } from "../BlurCrossfade";
import { ShimmerText } from "../ShimmerText";
import { nisthaAttr } from "../shared/inspect";
import { msOf, tokenOf, TravelDot, useReducedMotion } from "../shared/travel";
import {
  landingRouteOf,
  landsOn,
  linkPaths,
  linkTones,
  railDuration,
  routeOf,
  runningPaths,
  treeOrder,
  turnOf,
  type LinkTone,
  type TreeLink,
} from "./agentTree.logic";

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
  /** Rows waiting to join (useRowJoin). */
  waiting: ReadonlySet<string>;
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

/** The chevron slot holds a fold button (the tree has onFoldedChange). */
function hasChevron(slot: HTMLElement | null): boolean {
  return Boolean(slot?.querySelector("button"));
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
 * Every open child's link, read from the rendered rows. A rail drops from under the parent's
 * chevron when it has one (onFoldedChange), else from under its status icon, so it never starts in
 * an empty chevron slot. A branch runs to a step inside a child's chevron, or to half a step before
 * its icon when it has no chevron (a leaf, or any row without fold controls).
 */
function measureLinks(body: HTMLElement, root: AgentTreeNode, folded: Set<string>, radius: number): Map<string, TreeLink> {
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
    const ownToggle = find("data-tree-toggle", node.id);
    const x = isRoot || !hasChevron(ownToggle) ? centreX(own) : centreX(ownToggle);
    if (!own || !ownAt || x === null) return;
    const top = ownAt[1] + own.offsetWidth / 2;
    // Each child's rail segment picks up where the sibling above turned off, so segments never overlap.
    let above: TreeLink | null = null;
    for (const child of children) {
      const anchor = find("data-tree-anchor", child.id);
      const toggle = find("data-tree-toggle", child.id);
      const anchorAt = anchor && offsetIn(anchor, body);
      const toggleAt = toggle && offsetIn(toggle, body);
      // The chevron slot is only measured when it holds a chevron (it is hidden on narrow trees without one).
      const chevron = hasChevron(toggle) ? toggleAt : null;
      if (!anchorAt || (hasChevron(toggle) && !chevron)) continue;
      const branch = (child.children?.length ?? 0) > 0 && chevron !== null;
      const link: TreeLink = {
        id: child.id,
        x,
        top,
        from: above ? above.y - turnOf(above, radius) : top,
        y: anchorAt[1],
        end: branch && chevron ? chevron[0] + gap : anchorAt[0] - gap / 2,
        icon: anchorAt[0] + anchor.offsetWidth / 2,
      };
      links.set(child.id, link);
      above = link;
      walk(child, false);
    }
  };
  walk(root, true);
  return links;
}

const TONE: Record<LinkTone, string> = {
  queued: styles.connectorQueued,
  started: styles.connectorStarted,
  failed: styles.connectorFailed,
};

/**
 * Connectors, drawn in one svg over the rows from measured positions, so they meet each mark and
 * follow rows as they move. Each child has a rail segment (down from its parent, or from where the
 * sibling above turns off) and a branch that turns on a rounded corner (--radius-surface-sm) into its mark.
 * Lines in `undrawn` stay hidden until the row-join sequence draws them (useRowJoin). A dot travels
 * only along lines that are fully drawn.
 */
// body is state, not a ref: a child's layout effect runs before its parent's ref is set.
function Connectors({
  root,
  folded,
  body,
  undrawn,
}: {
  root: AgentTreeNode;
  folded: Set<string>;
  body: HTMLDivElement | null;
  undrawn: ReadonlySet<string>;
}) {
  const reduced = useReducedMotion();
  const [measured, setMeasured] = useState<{ links: Map<string, TreeLink>; radius: number }>({ links: new Map(), radius: 0 });
  const foldedKey = [...folded].sort().join("|");

  useLayoutEffect(() => {
    if (!body) return undefined;
    const measure = () => {
      const radius = lengthOf(body, "--radius-surface-sm");
      setMeasured({ links: measureLinks(body, root, folded, radius), radius });
    };
    measure();
    if (typeof ResizeObserver === "undefined") return undefined;
    // The body and every row: a row opening or growing moves the rows below it.
    const observer = new ResizeObserver(measure);
    observer.observe(body);
    body.querySelectorAll("li").forEach((item) => observer.observe(item));
    return () => observer.disconnect();
    // folded is rebuilt every render; foldedKey stands for it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [body, root, foldedKey]);

  const { links, radius } = measured;
  if (!links.size) return null;
  const tones = linkTones(root);
  const drawn = (id: string) => links.has(id) && !undrawn.has(id);
  const paths = runningPaths(root, folded).filter((path) => path.slice(1).every(drawn));
  const nodes = new Map<string, AgentTreeNode>();
  const index = (node: AgentTreeNode) => {
    nodes.set(node.id, node);
    node.children?.forEach(index);
  };
  index(root);

  return (
    <svg className={styles.connectors} aria-hidden="true" focusable="false">
      {[...links.values()].map((link) => {
        const d = linkPaths(link, radius);
        const tone = tones.get(link.id) ?? { rail: "queued", branch: "queued" };
        const shown = drawn(link.id) && styles.connectorDrawn;
        return (
          <g key={link.id} data-tree-link={link.id}>
            <path data-part="rail" className={cx(styles.connectorLine, TONE[tone.rail], shown)} d={d.rail} pathLength={1} />
            <path data-part="branch" className={cx(styles.connectorLine, TONE[tone.branch], shown)} d={d.branch} pathLength={1} />
          </g>
        );
      })}
      {reduced ? null : (
        <>
          {/* Running paths: once the whole route is drawn, a dot loops from the root to each running leaf. */}
          {paths.map((path) => {
            const points = routeOf(path, links, radius);
            return points.length ? <TravelDot key={path.join(">")} className={styles.connectorDot} points={points} /> : null;
          })}
          {/* Finished or stopped steps: once the link is drawn, one trip lands on the icon; a done check then draws in. */}
          {[...links.values()].map((link) => {
            const node = nodes.get(link.id);
            if (!node || !landsOn(node) || !drawn(link.id) || !body) return null;
            const icon = () => body.querySelector(`[data-tree-node="${CSS.escape(link.id)}"] .${styles.icon}`);
            const done = node.status === "done";
            return (
              <TravelDot
                key={`${link.id}:land`}
                className={styles.connectorDot}
                points={landingRouteOf(link, radius)}
                once
                playKey={node.status}
                onStart={done ? () => icon()?.classList.add(motion.strokeWait) : undefined}
                onLand={done ? () => icon()?.classList.replace(motion.strokeWait, motion.strokeDraw) : undefined}
                onStop={done ? () => icon()?.classList.remove(motion.strokeWait, motion.strokeDraw) : undefined}
              />
            );
          })}
        </>
      )}
    </svg>
  );
}

/** Resolves when `animation` ends; false if it was cancelled. */
function settle(animation: Animation): Promise<boolean> {
  return animation.finished.then(
    () => true,
    () => false,
  );
}

/** The next frame, so React can render what the last step changed. */
function frame(): Promise<void> {
  return new Promise((resolve) => requestAnimationFrame(() => resolve()));
}

/** A row's list item. */
function itemOf(body: HTMLElement, id: string): HTMLElement | null {
  return body.querySelector<HTMLElement>(`[data-tree-node="${CSS.escape(id)}"]`)?.parentElement ?? null;
}

/**
 * One row joins: its space opens, the parent's rail draws down to it, its branch draws out to its
 * mark (`onDrawn` then), and the row rises in. Resolves once it has risen, or early if it can't run.
 */
async function joinRow(body: HTMLElement, id: string, onDrawn: (id: string) => void, alive: () => boolean): Promise<void> {
  const item = itemOf(body, id);
  const row = item?.firstElementChild as HTMLElement | null;
  if (!item || !row || typeof item.animate !== "function") {
    item?.removeAttribute("data-join-wait");
    onDrawn(id);
    return;
  }
  const ease = tokenOf(body, "--motion-ease-out", "ease-out");

  // 1. Its space opens: height from 0 on --motion-duration-400 (320ms). A row below another also
  //    eases in the list gap, so nothing jumps.
  // The row leaves the wait state (rendered in the markup) for the joining state (content hidden).
  item.setAttribute("data-joining", "");
  item.removeAttribute("data-join-wait");
  const height = item.offsetHeight;
  const above = item.previousElementSibling;
  const gap = above && !above.hasAttribute("data-join-wait") ? lengthOf(body, "--space-1") : 0;
  item.style.overflow = "hidden";
  await settle(
    item.animate(
      [
        { height: "0px", marginBlockStart: `${-gap}px` },
        { height: `${height}px`, marginBlockStart: "0px" },
      ],
      { duration: msOf(body, "--motion-duration-400"), easing: ease },
    ),
  );
  item.style.removeProperty("overflow");
  if (!alive()) return;

  // 2–3. The rail draws down to it, then the branch out to its mark, each at RAIL_SPEED. The root has no line.
  if (!row.classList.contains(styles.root)) {
    for (const part of ["rail", "branch"]) {
      let path: SVGPathElement | null = null;
      for (let tries = 0; !path && tries < 4; tries += 1) {
        path = body.querySelector<SVGPathElement>(`[data-tree-link="${CSS.escape(id)}"] [data-part="${part}"]`);
        if (!path) await frame();
      }
      if (!path || !alive()) continue;
      await settle(
        path.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], {
          duration: railDuration(path.getTotalLength()),
          easing: ease,
          fill: "forwards",
        }),
      );
    }
  }
  onDrawn(id);
  if (!alive()) return;

  // 4. The row rises in: the kit's blur-rise (kit-rise-in) on the enter timing.
  const rise = row.animate(
    [
      { opacity: 0, filter: `blur(${tokenOf(body, "--motion-enter-blur", "0px")})`, transform: `translateY(${lengthOf(body, "--space-1")}px)` },
      { opacity: 1, filter: "blur(0px)", transform: "none" },
    ],
    { duration: msOf(body, "--motion-enter-duration"), easing: tokenOf(body, "--motion-enter-easing", "ease-out") },
  );
  item.removeAttribute("data-joining");
  await settle(rise);
}

interface JoinState {
  /** The tree's ids and folds this state was worked out for. */
  sig: string;
  /** Every id the tree has had: rows that are not new never animate again. */
  seen: ReadonlySet<string>;
  /** Rows waiting to join, whose lines are not drawn yet. */
  undrawn: ReadonlySet<string>;
}

/** The join state for a tree: every id it has is seen; shown ids that are new wait to join. */
function nextJoin(root: AgentTreeNode, folded: Set<string>, sig: string, prev: JoinState): JoinState {
  const fresh = treeOrder(root).filter((id) => !prev.seen.has(id));
  const shown = new Set(treeOrder(root, folded));
  return {
    sig,
    seen: new Set([...prev.seen, ...fresh]),
    undrawn: new Set([...prev.undrawn, ...fresh.filter((id) => shown.has(id))]),
  };
}

const NO_JOIN: JoinState = { sig: "", seen: new Set(), undrawn: new Set() };

/**
 * Rows join one at a time, in tree order: on first load every shown row, after that only new rows.
 * Rows that are new but inside a folded branch are just shown when it opens. Under reduced motion
 * everything shows at once. Returns the ids waiting to join: their rows render with
 * data-join-wait (in the server markup too) and their lines stay hidden until drawn.
 */
function useRowJoin(body: HTMLElement | null, root: AgentTreeNode | null | undefined, folded: Set<string>, reduced: boolean): ReadonlySet<string> {
  const all = root ? treeOrder(root) : [];
  const foldedKey = [...folded].sort().join("|");
  const sig = `${all.join("|")}#${foldedKey}`;
  // The first state is worked out up front, so the very first render (on the server too) already
  // marks every row as waiting: nothing shows and then hides.
  const [join, setJoin] = useState<JoinState>(() => (root ? nextJoin(root, folded, sig, NO_JOIN) : NO_JOIN));
  if (root && join.sig !== sig) setJoin(nextJoin(root, folded, sig, join));

  const taken = useRef(new Set<string>());
  const queue = useRef<string[]>([]);
  const busy = useRef(false);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  useLayoutEffect(() => {
    if (!body) return;
    if (reduced) {
      body.querySelectorAll("[data-joining]").forEach((item) => item.removeAttribute("data-joining"));
      return;
    }
    // Waiting rows are already hidden by their markup; queue them in tree order.
    for (const id of join.undrawn) {
      if (taken.current.has(id)) continue;
      taken.current.add(id);
      queue.current.push(id);
    }
    if (busy.current) return;
    busy.current = true;
    const drawn = (id: string) =>
      setJoin((current) => {
        const undrawn = new Set(current.undrawn);
        undrawn.delete(id);
        return { ...current, undrawn };
      });
    const run = async () => {
      // The next row starts only after the one before it has risen in.
      while (queue.current.length && alive.current) {
        await joinRow(body, queue.current.shift()!, drawn, () => alive.current);
      }
      busy.current = false;
    };
    void run();
  }, [body, join.undrawn, reduced]);

  return reduced ? new Set() : join.undrawn;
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
    <li className={styles.item} style={{ ["--tree-depth" as string]: depth }} data-join-wait={ctx.waiting.has(node.id) ? "" : undefined}>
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
        <span className={styles.status}>
          <BlurCrossfade contentKey={`${node.status}|${STATUS_TEXT[node.status]}`}>
            {node.status === "running" ? (
              <ShimmerText className={styles.liveWord}>{STATUS_TEXT[node.status]}</ShimmerText>
            ) : (
              STATUS_TEXT[node.status]
            )}
          </BlurCrossfade>
        </span>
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
              <Button size="sm" appearance="ghost" mode="neutral" iconStart="RotateCcw" onClick={() => ctx.onRetry?.(node.id)} aria-label={`Retry ${node.name}`}>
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
  const reduced = useReducedMotion();
  const undrawn = useRowJoin(body, root, foldedSet, reduced);
  const ctx: RowContext = {
    folded: foldedSet,
    waiting: undrawn,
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
        <Network size={16} strokeWidth={ICON_STROKE} className={styles.headIcon} aria-hidden="true" />
        <h3 id={labelId} className={styles.label}>
          {label}
        </h3>
        {root && allDone(root) ? (
          <Badge tone="success" size="sm">
            All complete
          </Badge>
        ) : root ? (
          <span className={styles.columns} aria-hidden="true">
            <span>status</span>
            <span className={cx(styles.end, styles.timeHead)}>time</span>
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
          <Connectors root={root} folded={foldedSet} body={body} undrawn={undrawn} />
        </div>
      ) : (
        <Empty icon="Network" title="No sub-agents yet" description="The orchestrator hasn't started any sub-agents. The tree grows here as it does." />
      )}
    </section>
  );
}
