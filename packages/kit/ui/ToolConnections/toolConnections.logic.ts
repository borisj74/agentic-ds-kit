import type { KitLabels } from "../shared/labels";
import type { ToolConnection, ToolConnectionStatus, ToolPermission } from "./ToolConnections.types";

export const PERMISSIONS: readonly ToolPermission[] = ["off", "ask", "allow"];

/** What the person last asked a connection to do, so a status change reads as its result. */
export type ConnectionAction = "test" | "reconnect";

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
  /** Connections that turned connected from testing in this update. Their check draws. */
  passed: Set<string>;
  /** Connections that came back from error or disconnected. Their tools rise back in. */
  reconnected: Set<string>;
}

/**
 * Compares the previous connections with the next ones. Nothing counts for a connection or tool
 * that was not there before, so a first load (or a new row) stays still and silent.
 * `actions` holds what the person last asked of each connection: a connection that comes back
 * after Reconnect reads "reconnected", even when it passed through testing on the way.
 */
export function diffConnections(
  previous: readonly ToolConnection[],
  next: readonly ToolConnection[],
  actions: ReadonlyMap<string, ConnectionAction>,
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
      const action = actions.get(connection.id);
      const cameBack = to === "connected" && (isBroken(from) || (from === "testing" && action === "reconnect"));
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
