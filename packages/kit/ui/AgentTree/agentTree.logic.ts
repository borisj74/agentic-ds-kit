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
