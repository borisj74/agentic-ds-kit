import type { AgentTreeNode } from "./AgentTree.types";

function hasRunning(node: AgentTreeNode): boolean {
  return (node.children ?? []).some((child) => child.status === "running" || hasRunning(child));
}

/**
 * The paths from the root to every running leaf: a running node with no running node under it.
 * A path stops at a folded branch, so a running agent inside it leads to the folded row (once).
 * Each path lists node ids, root first; a root that runs alone has no path.
 */
export function runningPaths(root: AgentTreeNode, folded: ReadonlySet<string> = new Set()): string[][] {
  const paths: string[][] = [];
  const seen = new Set<string>();
  const walk = (node: AgentTreeNode, trail: string[]) => {
    const here = [...trail, node.id];
    const isRoot = trail.length === 0;
    if (!isRoot && folded.has(node.id) && (node.status === "running" || hasRunning(node))) {
      if (!seen.has(node.id)) {
        seen.add(node.id);
        paths.push(here);
      }
      return;
    }
    if (!isRoot && node.status === "running" && !hasRunning(node)) {
      paths.push(here);
      return;
    }
    for (const child of node.children ?? []) walk(child, here);
  };
  walk(root, []);
  return paths;
}

/** A child step has started once it leaves the queue: its line turns from grey to the info tint. */
export function hasStarted(node: AgentTreeNode): boolean {
  return node.status !== "queued";
}

/** Node ids in tree order (the order rows join), root first. With `folded`, folded branches are not entered. */
export function treeOrder(root: AgentTreeNode, folded?: ReadonlySet<string>): string[] {
  const ids: string[] = [];
  const walk = (node: AgentTreeNode, isRoot: boolean) => {
    ids.push(node.id);
    if (!isRoot && folded?.has(node.id)) return;
    for (const child of node.children ?? []) walk(child, false);
  };
  walk(root, true);
  return ids;
}

/** A rail draws down at this pace, in px per second, kept between RAIL_MIN_MS and RAIL_MAX_MS. */
export const RAIL_SPEED = 520;
export const RAIL_MIN_MS = 100;
export const RAIL_MAX_MS = 260;

/** How long a line of `distance` px takes to draw: RAIL_SPEED, clamped. */
export function railDuration(distance: number): number {
  return Math.round(Math.min(RAIL_MAX_MS, Math.max(RAIL_MIN_MS, (distance / RAIL_SPEED) * 1000)));
}

/** A line's colour: grey while its child is queued, the info tint once started, the error border on a failure. */
export type LinkTone = "queued" | "started" | "failed";

/**
 * Tones for every child's rail segment and branch. A rail is made of segments, one per child, from
 * the sibling above's branch point (or the parent's chevron) down to this child's. The segment and
 * the branch both take the child's own tone.
 */
export function linkTones(root: AgentTreeNode): Map<string, { rail: LinkTone; branch: LinkTone }> {
  const tones = new Map<string, { rail: LinkTone; branch: LinkTone }>();
  const walk = (node: AgentTreeNode) => {
    for (const child of node.children ?? []) {
      const tone: LinkTone = child.status === "failed" ? "failed" : hasStarted(child) ? "started" : "queued";
      tones.set(child.id, { rail: tone, branch: tone });
      walk(child);
    }
  };
  walk(root);
  return tones;
}

/** One child's connector, measured in the tree body's px. */
export interface TreeLink {
  id: string;
  /** The parent's rail: x of its chevron (or the root icon) centre. */
  x: number;
  /** Bottom of the parent's chevron (or root icon) box, where the rail starts. */
  top: number;
  /** Where this child's own rail segment starts: the parent's mark, or where the sibling above turns off. */
  from?: number;
  /** Centre of the child's first row line, where the branch runs in. */
  y: number;
  /** Where the branch stops: inside the child's chevron box, or just before a leaf's icon. */
  end: number;
  /** Centre of the child's status icon, where a landing dot comes to rest. */
  icon: number;
}

/** The turn's radius, kept inside the link so short rails and branches stay clean. */
export function turnOf(link: TreeLink, radius: number): number {
  return Math.max(0, Math.min(radius, link.y - link.top, link.end - link.x));
}

/**
 * SVG path data: this child's rail segment (down from `from`, or the parent's mark), the rounded turn
 * and branch into the child, and the whole link from the parent's mark.
 */
export function linkPaths(link: TreeLink, radius: number): { rail: string; branch: string; whole: string } {
  const r = turnOf(link, radius);
  const { x, top, y, end } = link;
  const rail = `M ${x} ${link.from ?? top} V ${y - r}`;
  const turn = `Q ${x} ${y} ${x + r} ${y} H ${end}`;
  return { rail, branch: `M ${x} ${y - r} ${turn}`, whole: `M ${x} ${top} V ${y - r} ${turn}` };
}

/**
 * The dot's route along one running path (ids, root first): down each rail, round each turn
 * (sampled from the same curve), along each branch, then down the next rail.
 */
export function routeOf(path: readonly string[], links: ReadonlyMap<string, TreeLink>, radius: number): [number, number][] {
  const points: [number, number][] = [];
  for (let index = 1; index < path.length; index += 1) {
    const link = links.get(path[index]);
    if (!link) return [];
    const r = turnOf(link, radius);
    points.push([link.x, link.top], [link.x, link.y - r]);
    for (const t of [0.25, 0.5, 0.75]) {
      // Quadratic from (x, y - r) through control (x, y) to (x + r, y).
      const u = 1 - t;
      points.push([link.x + t * t * r, u * u * (link.y - r) + 2 * u * t * link.y + t * t * link.y]);
    }
    points.push([link.x + r, link.y]);
    const next = links.get(path[index + 1] ?? "");
    points.push(next ? [next.x, link.y] : [link.end, link.y]);
  }
  return points.length > 1 ? points : [];
}

/**
 * What dot a child's link carries. A running path loops its dot (see runningPaths), so a link gets
 * its own dot only once its step has finished or stopped: one trip that lands on the step's icon.
 * Queued steps have none until they start.
 */
export function landsOn(node: AgentTreeNode): boolean {
  return node.status === "done" || node.status === "failed" || node.status === "waiting";
}

/** A landing dot's route: down the parent's rail, round the turn, along the branch onto the icon. */
export function landingRouteOf(link: TreeLink, radius: number): [number, number][] {
  const r = turnOf(link, radius);
  const points: [number, number][] = [
    [link.x, link.top],
    [link.x, link.y - r],
  ];
  for (const t of [0.25, 0.5, 0.75]) {
    const u = 1 - t;
    points.push([link.x + t * t * r, u * u * (link.y - r) + 2 * u * t * link.y + t * t * link.y]);
  }
  points.push([link.x + r, link.y], [link.icon, link.y]);
  return points;
}
