"use client";

import { AppShellPattern } from "../../packages/kit/patterns/AppShellPattern";
import { AgentPermissionsPattern, type AgentPermissionsRequestState } from "../../packages/kit/patterns/AgentPermissionsPattern";
import { northwindShell } from "./northwindShell";

const REQUEST: Record<string, AgentPermissionsRequestState> = {
  default: "pending",
  "edit-drawer": "pending",
  granted: "granted",
  denied: "denied",
  error: "error",
};

/** agent-permissions as a full screen in the Northwind shell, Settings current (the shell has no Agents row). `view` picks the request state or opens Edit. */
export function AgentPermissionsScreen({ view = "default" }: { view?: string }) {
  return (
    <AppShellPattern {...northwindShell("settings")}>
      <AgentPermissionsPattern
        key={view}
        request={REQUEST[view] ?? "pending"}
        defaultEditing={view === "edit-drawer" ? "refunds" : undefined}
        topBar={false}
      />
    </AppShellPattern>
  );
}
