"use client";

// Content patterns are copy-in only (npx agentic-ds-kit add <id>), not package exports:
// render them from their kit source.
import { useSyncExternalStore } from "react";
import { Button, type SideNavItemData } from "agentic-ds-kit";
import { AppShellPattern } from "../../packages/kit/patterns/AppShellPattern";
import type { AppShellNav, AppShellPatternProps } from "../../packages/kit/patterns/AppShellPattern";
import { DashboardPattern } from "../../packages/kit/patterns/DashboardPattern";
import type { DashboardPatternProps } from "../../packages/kit/patterns/DashboardPattern";
import { sampleExchange } from "../../packages/kit/patterns/DashboardPattern/dashboard-data";
import { EmptyFirstRunPattern } from "../../packages/kit/patterns/EmptyFirstRunPattern";
import { ListDetailPattern } from "../../packages/kit/patterns/ListDetailPattern";
import { SettingsFormPattern } from "../../packages/kit/patterns/SettingsFormPattern";
import { SettingsPattern } from "../../packages/kit/patterns/SettingsPattern";
import {
  ACCOUNT_MENU,
  COMMANDS,
  DemoLogo,
  NAV_ITEMS,
  NOTIFICATIONS,
  PROJECTS,
  REQUESTS,
  WORKSPACE_MENU,
} from "./AppShellDemo";
import { northwindShell } from "./northwindShell";
import styles from "../playground.module.css";

/** The list-detail screens (lib/pattern-screens PATTERN_VIEWS["list-detail"]) as the open invoice. */
function listDetailSelectedId(view?: string): string | undefined {
  return view === "none" ? undefined : "INV-1842";
}

/** The dashboard's screens (lib/pattern-screens PATTERN_VIEWS.dashboard) as pattern props. */
function dashboardViewProps(view?: string): DashboardPatternProps {
  switch (view) {
    case "compare":
      return { defaultCompare: true };
    case "metric":
      return { defaultSelectedMetric: "overdue", defaultCompare: true };
    case "empty":
      return { metrics: [] };
    case "loading":
      return { loading: true };
    case "chat":
      return {
        panel: {
          defaultOpen: true,
          defaultTab: "ask",
          defaultContext: "MRR movements · Last 3 months",
          defaultMessages: sampleExchange("3m"),
        },
      };
    default:
      return {};
  }
}

/** dashboard as a full screen: its own shell, as the Northwind reference (Home current). */
export function DashboardScreen({ view }: { view?: string }) {
  return <DashboardPattern {...dashboardViewProps(view)} shell={northwindShell("home")} />;
}

/**
 * A new workspace's nav: Home carries the setup count (3/5), and Invoices drops the dashboard's
 * count, so an empty list never claims invoices.
 */
function firstRunNavItems(items: SideNavItemData[]): SideNavItemData[] {
  return items.map((item) => {
    if (item.items?.length) return { ...item, items: firstRunNavItems(item.items) };
    if (item.id === "home") return { ...item, badge: "3/5" };
    if (item.id === "invoices") return { ...item, badge: undefined };
    return item;
  });
}

/** The Northwind shell for a first run: nav open, Billing > Invoices current. */
function firstRunShell(): Omit<AppShellPatternProps, "children"> {
  const shell = northwindShell("invoices");
  const nav = shell.nav as AppShellNav;
  return { ...shell, defaultCollapsed: false, nav: { ...nav, items: firstRunNavItems(nav.items ?? []) } };
}

/** empty-first-run as a full screen: its own page in the Northwind shell, Billing > Invoices current. */
export function EmptyFirstRunScreen() {
  return <EmptyFirstRunPattern shell={firstRunShell()} />;
}

/** Ledgerline's nav with Invoices current and its overdue count, as on the Paper list-detail board. */
const LEDGERLINE_INVOICES_NAV: SideNavItemData[] = NAV_ITEMS.map((item) =>
  item.id === "invoices" ? { ...item, active: true, badge: "14" } : { ...item, active: false },
);

/** The app-shell example's Ledgerline chrome (inset, nav open), for the list-detail screen. */
const LEDGERLINE_SHELL: Omit<AppShellPatternProps, "children"> = {
  layout: "inset",
  notifications: {
    tabs: [
      { id: "notifications", label: "Notifications", items: NOTIFICATIONS },
      { id: "requests", label: "Requests", items: REQUESTS, emptyTitle: "No requests", emptyDescription: "Review and approval asks land here." },
    ],
  },
  workspace: { name: "Ledgerline", mark: <DemoLogo />, menu: WORKSPACE_MENU },
  nav: { title: "Ledgerline", markIcon: <DemoLogo onBrand />, items: LEDGERLINE_INVOICES_NAV },
  subtitle: "Billing ops",
  search: { groups: COMMANDS },
  projects: { items: PROJECTS, onNew: () => {} },
  account: { name: "Priya Nair", secondary: "Finance lead", initials: "PN", menu: ACCOUNT_MENU },
};

/** list-detail as a full screen in the open Ledgerline shell, Invoices current. */
export function ListDetailScreen({ view }: { view?: string }) {
  return (
    <AppShellPattern {...LEDGERLINE_SHELL}>
      {/* The pattern is its own layout-canvas; main only adds the landmark. */}
      <main className={styles.landmark}>
        <ListDetailPattern selectedId={listDetailSelectedId(view)} />
      </main>
    </AppShellPattern>
  );
}

/* Below a --grid-breakpoint-* token, read at runtime (fallback in rem). */
function widthQuery(token: string, fallback: string): string {
  const value = getComputedStyle(document.documentElement).getPropertyValue(token).trim();
  return `(width < ${value || fallback})`;
}

function useBelow(token: string, fallback: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const query = window.matchMedia(widthQuery(token, fallback));
      query.addEventListener("change", onChange);
      return () => query.removeEventListener("change", onChange);
    },
    () => window.matchMedia(widthQuery(token, fallback)).matches,
    () => false,
  );
}

/**
 * settings-form as a full screen inside the settings pattern's shell (Billing current, Back to app on top).
 * Below --grid-breakpoint-md the shell drops its nav, so the form gets a Back to Settings step; below
 * --grid-breakpoint-sm the form goes narrow and Ask grows to lg (40).
 */
export function SettingsFormScreen() {
  const shellNarrow = useBelow("--grid-breakpoint-md", "64rem");
  const formNarrow = useBelow("--grid-breakpoint-sm", "40rem");
  return (
    <SettingsPattern section="billing" appHref="#" sectionHref={(id) => `/frame/patterns/settings?view=${id}`}>
      <main className={styles.landmark} aria-label="Settings: Billing details">
        <SettingsFormPattern
          breadcrumbs={
            shellNarrow ? [{ label: "Settings", href: "/frame/patterns/settings?view=index" }, { label: "Billing details" }] : undefined
          }
          headerActions={
            <Button appearance="outline" mode="neutral" size={formNarrow ? "lg" : "sm"} iconStart="MessageCircle">
              Ask
            </Button>
          }
        />
      </main>
    </SettingsPattern>
  );
}
