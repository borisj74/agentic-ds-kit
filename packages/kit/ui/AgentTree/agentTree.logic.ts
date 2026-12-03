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

/** Ids on any running path, root left out: their connectors take the running tint. */
export function onRunningPath(paths: readonly string[][]): Set<string> {
  return new Set(paths.flatMap((path) => path.slice(1)));
}

/** A child step has started once it leaves the queue: its connector draws in then. */
export function hasStarted(node: AgentTreeNode): boolean {
  return node.status !== "queued";
}

/** One child's connector, measured in the tree body's px. */
export interface TreeLink {
  id: string;
  /** The parent's rail: x of its chevron (or the root icon) centre. */
  x: number;
  /** Bottom of the parent's chevron (or root icon) box, where the rail starts. */
  top: number;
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

/** SVG path data: the rail down from the parent, then the rounded turn and branch into the child. */
export function linkPaths(link: TreeLink, radius: number): { rail: string; branch: string; whole: string } {
  const r = turnOf(link, radius);
  const { x, top, y, end } = link;
  const rail = `M ${x} ${top} V ${y - r}`;
  const turn = `Q ${x} ${y} ${x + r} ${y} H ${end}`;
  return { rail, branch: `M ${x} ${y - r} ${turn}`, whole: `${rail} ${turn}` };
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
