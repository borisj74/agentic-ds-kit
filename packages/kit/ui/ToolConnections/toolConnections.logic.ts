import type { KitLabels } from "../shared/labels";
import type { ToolConnection, ToolConnectionStatus, ToolPermission } from "./ToolConnections.types";

export const PERMISSIONS: readonly ToolPermission[] = ["off", "ask", "allow"];

/** Each connection's last status other than testing, so a testing spell reads as a test or a reconnect. */
export type SettledStatuses = ReadonlyMap<string, ToolConnectionStatus>;

/** The settled map after `connections`: testing keeps the status it started from. */
export function settleStatuses(settled: SettledStatuses, connections: readonly ToolConnection[]): SettledStatuses {
  const next = new Map(settled);
  for (const connection of connections) {
    if (connection.status !== "testing") next.set(connection.id, connection.status);
  }
  return next;
}

/** Testing that started from error or disconnected is a reconnect: its Reconnect button shows a spinner. */
export function isReconnecting(connection: ToolConnection, settled: SettledStatuses): boolean {
  const from = settled.get(connection.id);
  return connection.status === "testing" && from !== undefined && isBroken(from);
}

export function statusWord(labels: KitLabels, status: ToolConnectionStatus): string {
  if (status === "testing") return labels.testing;
  if (status === "error") return labels.danger;
  if (status === "disconnected") return labels.disconnected;
  return labels.connected;
}

export function permissionWord(labels: KitLabels, permission: ToolPermission): string {
  if (permission === "off") return labels.permissionOff;
  if (permission === "ask") return labels.modeAsk;
  return labels.permissionAllow;
}

/** The hint in each option's tooltip. */
export function permissionHint(labels: KitLabels, permission: ToolPermission): string {
  if (permission === "off") return labels.permissionOffHint;
  if (permission === "ask") return labels.permissionAskHint;
  return labels.permissionAllowHint;
}

/**
 * The footer's counts, from the statuses. A connection whose tools are all off is left out: the
 * agent can't use it, so its health isn't part of "4 of 4 healthy".
 */
export function footerCounts(connections: readonly ToolConnection[]): { ok: number; total: number; testing: number } {
  const counted = connections.filter((connection) => connection.tools.some((tool) => tool.permission !== "off"));
  return {
    ok: counted.filter((connection) => connection.status === "connected").length,
    total: counted.length,
    testing: counted.filter((connection) => connection.status === "testing").length,
  };
}

/** Error and disconnected connections lock their tools; the reason is shown and described. */
export function isBroken(status: ToolConnectionStatus): boolean {
  return status === "error" || status === "disconnected";
}

/** The name a tool's radio group carries, e.g. "Gmail Send email". */
export function toolLabel(connection: Pick<ToolConnection, "name">, toolName: string): string {
  return `${connection.name} ${toolName}`;
}

export function toolKey(connectionId: string, toolId: string): string {
  return `${connectionId}\u0001${toolId}`;
}

export interface ConnectionsDiff {
  /** The polite announcement: test results, reconnect results and permission changes only. */
  notice: string;
  /** Tools whose permission changed in this update (toolKey). Their row glows once. */
  changedTools: Set<string>;
  /** Connections that passed a test (testing to connected, not a reconnect) in this update. */
  passed: Set<string>;
  /** Connections that came back from error or disconnected. Their tools rise back in. */
  reconnected: Set<string>;
}

/**
 * Compares the previous connections with the next ones. Nothing counts for a connection or tool
 * that was not there before, so a first load (or a new row) stays still and silent.
 * `settled` holds each connection's last status other than testing: one that was broken and comes
 * back reads "reconnected", even when it passed through testing on the way.
 */
export function diffConnections(
  previous: readonly ToolConnection[],
  next: readonly ToolConnection[],
  settled: SettledStatuses,
  labels: KitLabels,
): ConnectionsDiff {
  const before = new Map(previous.map((connection) => [connection.id, connection]));
  const notices: string[] = [];
  const changedTools = new Set<string>();
  const passed = new Set<string>();
  const reconnected = new Set<string>();

  for (const connection of next) {
    const old = before.get(connection.id);
    if (!old) continue;
    const from = old.status;
    const to = connection.status;
    if (from !== to) {
      const was = settled.get(connection.id);
      const cameBack = to === "connected" && (isBroken(from) || (from === "testing" && was !== undefined && isBroken(was)));
      if (cameBack) {
        reconnected.add(connection.id);
        notices.push(labels.reconnected(connection.name));
      } else if (from === "testing" && to === "connected") {
        passed.add(connection.id);
        notices.push(labels.testPassed(connection.name));
      } else if (from === "testing" && to === "error") {
        notices.push(labels.testFailed(connection.name, connection.error));
      }
    }
    const oldTools = new Map(old.tools.map((tool) => [tool.id, tool.permission]));
    for (const tool of connection.tools) {
      const was = oldTools.get(tool.id);
      if (was === undefined || was === tool.permission) continue;
      changedTools.add(toolKey(connection.id, tool.id));
      notices.push(labels.permissionChanged(toolLabel(connection, tool.name), permissionWord(labels, tool.permission)));
    }
  }

  return { notice: notices.join(". "), changedTools, passed, reconnected };
}
