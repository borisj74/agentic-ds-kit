"use client";

import { AppShellPattern } from "../../packages/kit/patterns/AppShellPattern";
import { IntegrationsPattern } from "../../packages/kit/patterns/IntegrationsPattern";
import { northwindShell } from "./northwindShell";

/** integrations as a full screen in the Northwind shell, Settings current. `view` picks the state: an open dialog or panel, attention, empty search or loading. */
export function IntegrationsScreen({ view = "default" }: { view?: string }) {
  return (
    <AppShellPattern {...northwindShell("settings")}>
      <IntegrationsPattern
        key={view}
        chrome={false}
        attention={view === "attention"}
        loading={view === "loading"}
        defaultQuery={view === "empty" ? "quickbok invoices" : ""}
        defaultConnectId={view === "connecting" ? "quickbooks" : undefined}
        defaultConfigureId={view === "configure" ? "netsuite" : undefined}
      />
    </AppShellPattern>
  );
}
