import type { ComponentPropsWithoutRef, ReactNode, Ref } from "react";

/** connected works; testing is being checked now; error failed its last check; disconnected has no access. */
export type ToolConnectionStatus =
  "connected" | "testing" | "error" | "disconnected";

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
  /** The app's own logo (an inline SVG or element), shown on a neutral tile in its own colours. Decorative: the name stays the accessible name. The kit bundles no brand logos. */
  logo?: ReactNode;
  /** Logo image URL, used when there is no logo. Left out too, the name's initials show in a square Avatar. */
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

/** A tool the user can add from the Connect a tool menu. */
export interface AvailableTool {
  id: string;
  name: string;
  /** The app's own logo, shown as the menu item's icon. Decorative. */
  logo?: ReactNode;
  /** One line on what it does, under the name in the menu. */
  description?: string;
}

type ToolConnectionsOwnedKeys = "children" | "title";

/** `ref`, `className` and other native attributes land on the root article (the kit Card). */
export interface ToolConnectionsProps extends Omit<
  ComponentPropsWithoutRef<"article">,
  ToolConnectionsOwnedKeys
> {
  connections: ToolConnection[];
  /** (connectionId, toolId, permission) => void. Applies at once; pass the new permission back in. */
  onPermissionChange: (
    connectionId: string,
    toolId: string,
    permission: ToolPermission,
  ) => void;
  /** (id?) => void. Test all in the header calls it with no id: test every connection. Set each to testing, then connected or error with a reason. */
  onTest: (id?: string) => void;
  /** True while a Test all run is in progress: Test all shows its spinner and the footer counts the checks. */
  testing?: boolean;
  /** (id) => void. Reconnect shows in place of the switch on error and disconnected connections. */
  onReconnect: (id: string) => void;
  /** (id) => void. Adds a More actions menu with Disconnect to each connection. */
  onDisconnect?: (id: string) => void;
  /** Tools the user can add. With onConnect, a Connect a tool menu lists them under the list. */
  available?: AvailableTool[];
  /** (id) => void. The user picked an available tool; add it to connections. */
  onConnect?: (id: string) => void;
  /** Card name, heading and list name. Default KitLabels toolConnections ("Tools and connections"). */
  title?: string;
  ref?: Ref<HTMLElement>;
}
