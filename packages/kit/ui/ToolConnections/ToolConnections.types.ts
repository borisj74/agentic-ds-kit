import type { ComponentPropsWithoutRef, Ref } from "react";

/** connected works; testing is being checked now; error failed its last check; disconnected has no access. */
export type ToolConnectionStatus = "connected" | "testing" | "error" | "disconnected";

/** off: the agent never uses the tool; ask: it asks first each time; allow: it uses it on its own. */
export type ToolPermission = "off" | "ask" | "allow";

export interface ConnectionTool {
  id: string;
  /** e.g. "Send email". */
  name: string;
  /** One line on what the tool does. */
  description?: string;
  permission: ToolPermission;
}

export interface ToolConnection {
  id: string;
  /** Provider or server name, e.g. "Gmail". */
  name: string;
  /** Logo URL, shown in a square Avatar. Left out, the name's initials show. */
  icon?: string;
  /** The account it acts as, e.g. "ana@example.com". */
  account?: string;
  status: ToolConnectionStatus;
  /** When it was last checked, as display text, e.g. "Checked 2m ago". */
  lastChecked?: string;
  /** Why the last check failed or why it is disconnected, in plain words. Shown and announced. */
  error?: string;
  tools: ConnectionTool[];
}

type ToolConnectionsOwnedKeys = "children" | "title";

/** `ref`, `className` and other native attributes land on the root article (the kit Card). */
export interface ToolConnectionsProps extends Omit<ComponentPropsWithoutRef<"article">, ToolConnectionsOwnedKeys> {
  connections: ToolConnection[];
  /** (connectionId, toolId, permission) => void. Applies at once; pass the new permission back in. */
  onPermissionChange: (connectionId: string, toolId: string, permission: ToolPermission) => void;
  /** (id) => void. Set the connection to testing, then connected or error with a reason. */
  onTest: (id: string) => void;
  /** (id) => void. Shown in place of Test on error and disconnected connections. */
  onReconnect: (id: string) => void;
  /** (id) => void. Adds Disconnect (outline danger) at the end of a connection's tools. */
  onDisconnect?: (id: string) => void;
  /** Card name, heading and list name. Default KitLabels toolConnections ("Tools and connections"). */
  title?: string;
  ref?: Ref<HTMLElement>;
}
