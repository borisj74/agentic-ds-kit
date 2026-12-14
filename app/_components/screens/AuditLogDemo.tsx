"use client";

import { useState } from "react";
import { AuditLogScreen, type AuditLogEvent, type AuditLogFilters, type AuditLogRange } from "agentic-ds-kit";
import type { ScreenState } from "@/lib/screens";
import { SAMPLE_AUDIT_EVENTS, SAMPLE_AUDIT_RANGE } from "../../../packages/kit/ui/AuditLogScreen/auditLog.sample";
import { DEMO_USER } from "./demoUser";

/** People with a photo (public/faces), so the log reads as a mix of photos and initials; the kit sample
    stays initials-only, since it ships without images. Dana Whit and Alex Morgan match the Agents list
    demo and the signed-in account (DEMO_USER). Agents and Northwind (System) keep their icons. */
const PHOTOS: Record<string, string> = {
  "Dana Whit": "/faces/iris-okafor.jpg",
  [DEMO_USER.name]: DEMO_USER.src,
  "Lee Park": "/faces/jordan-lee.jpg",
  "Priya Shah": "/faces/maya-chen.jpg",
};

const EVENTS: AuditLogEvent[] = SAMPLE_AUDIT_EVENTS.map((event) =>
  event.actor.kind === "person" && PHOTOS[event.actor.name]
    ? { ...event, actor: { ...event.actor, src: PHOTOS[event.actor.name] } }
    : event,
);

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
      events={EVENTS}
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
