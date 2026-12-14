"use client";

import { useState } from "react";
import { AuditLogScreen, type AuditLogFilters, type AuditLogRange } from "agentic-ds-kit";
import type { ScreenState } from "@/lib/screens";
import { SAMPLE_AUDIT_EVENTS, SAMPLE_AUDIT_RANGE } from "../../../packages/kit/ui/AuditLogScreen/auditLog.sample";
import { DEMO_USER } from "./demoUser";

const ALL_FILTERS: AuditLogFilters = { actorKind: "all", query: "", actorId: "all", action: "all", resource: "all" };

const FILTERS: Partial<Record<ScreenState, AuditLogFilters>> = {
  "agents-only": { ...ALL_FILTERS, actorKind: "agents" },
  /* Northwind's own jobs never delete anything, so this matches no events. */
  "filtered-empty": { ...ALL_FILTERS, actorKind: "system", action: "deleted" },
};

/** The live Audit log with its sample events, in one of its page states. Detail open shows an update with its changes, open in place. */
export function AuditLogDemo({ state }: { state: ScreenState }) {
  const [selected, setSelected] = useState<string | null>(state === "detail-open" ? "evt_8f2217" : null);
  const [filters, setFilters] = useState<AuditLogFilters>(FILTERS[state] ?? ALL_FILTERS);
  const [range, setRange] = useState<AuditLogRange>(SAMPLE_AUDIT_RANGE);
  return (
    <AuditLogScreen
      user={DEMO_USER}
      key={state}
      events={SAMPLE_AUDIT_EVENTS}
      selectedId={selected}
      onSelect={setSelected}
      filters={filters}
      onFiltersChange={setFilters}
      range={range}
      onRangeChange={setRange}
      loading={state === "loading"}
      empty={state === "empty"}
      hasMore={state === "default"}
      onLoadMore={() => undefined}
      onExport={() => undefined}
      onAction={() => undefined}
      onNavigate={() => undefined}
    />
  );
}
