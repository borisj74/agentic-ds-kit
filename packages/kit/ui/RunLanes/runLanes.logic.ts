import type { RunLanesTask, RunLanesTaskStatus } from "./RunLanes.types";

/** The status word every card, gate and popover shows or says. */
export const RUN_LANES_STATUS_WORD: Record<RunLanesTaskStatus, string> = {
  done: "Done",
  running: "Running",
  failed: "Failed",
  pending: "Planned",
  waiting: "Needs you",
};

/** Step column per task: 0 with no incoming link, else one more than its latest incoming task. */
export function columnsOf(tasks: RunLanesTask[]): Map<string, number> {
  const byId = new Map(tasks.map((task) => [task.id, task]));
  const incoming = new Map<string, string[]>();
  for (const task of tasks) {
    for (const target of task.next ?? []) {
      if (!byId.has(target)) continue;
      incoming.set(target, [...(incoming.get(target) ?? []), task.id]);
    }
  }
  const columns = new Map<string, number>();
  const visiting = new Set<string>();
  const column = (id: string): number => {
    const known = columns.get(id);
    if (known !== undefined) return known;
    // A loop in `next` would never end; treat the repeated task as a first step.
    if (visiting.has(id)) return 0;
    visiting.add(id);
    const from = incoming.get(id) ?? [];
    const value = from.length ? Math.max(...from.map(column)) + 1 : 0;
    visiting.delete(id);
    columns.set(id, value);
    return value;
  };
  for (const task of tasks) column(task.id);
  return columns;
}

/** Ids of the tasks that hand to `id`. */
export function incomingOf(tasks: RunLanesTask[], id: string): RunLanesTask[] {
  return tasks.filter((task) => task.next?.includes(id));
}

/** "Approve deploy" → "deploy": the thing a gate approves, for "Approve deploy" / "Reject deploy". */
export function subjectOf(title: string): string {
  const match = /^approve\s+(.+)$/i.exec(title.trim());
  return match ? match[1] : title.trim();
}

/** A connector's look: planned work is dashed, a handoff into a waiting step is caution, into running work is primary. */
export type RunLanesEdgeTone = "default" | "planned" | "attention" | "active";

export function edgeToneOf(target: RunLanesTask): RunLanesEdgeTone {
  if (target.status === "waiting") return "attention";
  if (target.status === "pending") return "planned";
  if (target.status === "running") return "active";
  return "default";
}

/**
 * An elbow from (x1, y1) to (x2, y2): along the source row, a turn at `bendX`, then into the
 * target. Corners round by up to `radius`. Same row: one straight line.
 */
export function elbowPath(x1: number, y1: number, x2: number, y2: number, bendX: number, radius: number): string {
  if (Math.abs(y2 - y1) < 1) return `M ${x1} ${y1} H ${x2}`;
  const bend = Math.max(x1, Math.min(bendX, x2));
  const dy = Math.sign(y2 - y1);
  const r = Math.max(0, Math.min(radius, Math.abs(y2 - y1) / 2, bend - x1, x2 - bend));
  return [
    `M ${x1} ${y1}`,
    `H ${bend - r}`,
    `Q ${bend} ${y1} ${bend} ${y1 + dy * r}`,
    `V ${y2 - dy * r}`,
    `Q ${bend} ${y2} ${bend + r} ${y2}`,
    `H ${x2}`,
  ].join(" ");
}
