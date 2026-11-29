"use client";

import { useState, useSyncExternalStore, type ReactNode } from "react";
import { Drawer, IconButton, PageHeader, SideNav, type BreadcrumbItem } from "agentic-ds-kit";
import { USER, WORKSPACE } from "@/lib/showcase/billing-fix";
import styles from "./showcase.module.css";

type Destination = "overview" | "agents" | "runs" | "review" | "workflows" | "tools";

const NAV: { id: Destination; label: string; icon: string }[] = [
  { id: "overview", label: "Overview", icon: "LayoutGrid" },
  { id: "agents", label: "Agents", icon: "Bot" },
  { id: "runs", label: "Runs", icon: "Play" },
  { id: "review", label: "Review", icon: "ClipboardCheck" },
  { id: "workflows", label: "Workflows", icon: "Workflow" },
  { id: "tools", label: "Tools", icon: "Wrench" },
];

/** Below --grid-breakpoint-md, read from the token so the shell switches where the kit screens do. */
function narrowQuery() {
  const value = getComputedStyle(document.documentElement).getPropertyValue("--grid-breakpoint-md").trim() || "64rem";
  return `(width < ${value})`;
}

function subscribeNarrow(onChange: () => void) {
  const list = window.matchMedia(narrowQuery());
  list.addEventListener("change", onChange);
  return () => list.removeEventListener("change", onChange);
}

export function useNarrow() {
  return useSyncExternalStore(subscribeNarrow, () => window.matchMedia(narrowQuery()).matches, () => false);
}

/**
 * The Northwind app around the steps that are not whole kit screens: the same SideNav, Drawer and
 * PageHeader the RunHandoffsScreen and ReviewQueueScreen render, so every step reads as one product.
 */
export function NorthwindShell({
  active,
  label,
  title,
  subtitle,
  eyebrow,
  breadcrumbs,
  actions,
  children,
}: {
  active: Destination;
  /** Names the main landmark. */
  label: string;
  title: string;
  subtitle?: ReactNode;
  eyebrow?: string;
  breadcrumbs?: BreadcrumbItem[];
  actions?: ReactNode;
  children: ReactNode;
}) {
  const narrow = useNarrow();
  const [navOpen, setNavOpen] = useState(false);

  const nav = (
    <SideNav
      aria-label="App"
      title={WORKSPACE.name}
      radius="none"
      showHeader={!narrow}
      items={NAV.map((item) => ({
        id: item.id,
        label: item.label,
        icon: item.icon,
        active: item.id === active,
        onClick: () => setNavOpen(false),
      }))}
      account={{ name: USER.name, secondary: USER.email }}
    />
  );

  return (
    <div className="layout-shell layout-shell--inset layout-shell--viewport">
      <div className={narrow ? `layout-app ${styles.narrowApp}` : "layout-app"}>
        {narrow ? null : nav}
        <main className={`layout-canvas layout-canvas--sticky-header ${styles.main}`} aria-label={label}>
          <div className="layout-header">
            <PageHeader
              title={title}
              subtitle={subtitle}
              eyebrow={eyebrow}
              breadcrumbs={breadcrumbs}
              actions={
                <>
                  {narrow ? (
                    <IconButton
                      icon="Menu"
                      ariaLabel="Menu"
                      appearance="ghost"
                      mode="neutral"
                      aria-expanded={navOpen}
                      onClick={() => setNavOpen(true)}
                    />
                  ) : null}
                  {actions}
                </>
              }
            />
          </div>
          <div className="layout-content">{children}</div>
        </main>
      </div>
      {narrow ? (
        <Drawer open={navOpen} onClose={() => setNavOpen(false)} side="left" size="sm" title={WORKSPACE.name} eyebrow="App">
          {nav}
        </Drawer>
      ) : null}
    </div>
  );
}
