"use client";

import { IntegrationsPattern } from "../../packages/kit/patterns/IntegrationsPattern";

/** integrations as a full screen. `view` picks the state: an open dialog or panel, attention, empty search or loading. */
export function IntegrationsScreen({ view = "default" }: { view?: string }) {
  return (
    <IntegrationsPattern
      key={view}
      attention={view === "attention"}
      loading={view === "loading"}
      defaultQuery={view === "empty" ? "quickbok invoices" : ""}
      defaultConnectId={view === "connecting" ? "quickbooks" : undefined}
      defaultConfigureId={view === "configure" ? "netsuite" : undefined}
    />
  );
}
