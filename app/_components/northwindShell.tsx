"use client";

import type { ReactNode } from "react";
import { PageHeader } from "agentic-ds-kit";
import type { SideNavItemData } from "agentic-ds-kit";
// Content patterns are copy-in only (npx agentic-ds-kit add <id>), not package exports:
// render them from their kit source.
import { AppShellPattern } from "../../packages/kit/patterns/AppShellPattern";
import type { AppShellAccount, AppShellNav, AppShellPatternProps, AppShellWorkspace } from "../../packages/kit/patterns/AppShellPattern";
import { DASHBOARD_DEMO_SHELL } from "../../packages/kit/patterns/DashboardPattern";
import { DemoLogo } from "./AppShellDemo";

/** A row of the Northwind nav: a top-level id, or a Billing child (invoices, payments, plans). */
export type NorthwindNavId = "home" | "customers" | "invoices" | "payments" | "plans" | "reports" | "settings";

const SETTINGS_ROW: SideNavItemData = { id: "settings", label: "Settings", icon: "Settings" };

/**
 * The profile menu: profile, settings and docs, then Switch account (Maya's account selected,
 * a second sample account) and Add account; the "sign-out" item becomes the panel footer.
 * Each account row leads with the person's photo (kit Avatar with a presence mark: Maya online, Jordan away) and
 * puts the email in its description. Every pick is a sample.
 */
const PROFILE_MENU: AppShellAccount["menu"] = [
  {
    items: [
      { id: "profile", label: "View profile", icon: "User", shortcut: "⌘⇧P" },
      { id: "settings", label: "Account settings", icon: "Settings", shortcut: "⌘," },
      { id: "docs", label: "Documentation", icon: "FileText" },
    ],
  },
  {
    heading: "Switch account",
    selection: "radio",
    items: [
      {
        id: "account-maya",
        label: "Maya Chen",
        description: "maya@northwind.example",
        avatar: { src: "/faces/maya-chen.jpg", initials: "MC", presence: "online" },
        selected: true,
      },
      {
        id: "account-jordan",
        label: "Jordan Lee",
        description: "jordan@northwind.example",
        avatar: { src: "/faces/jordan-lee.jpg", initials: "JL", presence: "away" },
      },
    ],
  },
  { items: [{ id: "add-account", label: "Add account", icon: "Plus" }] },
  { items: [{ id: "sign-out", label: "Sign out", icon: "LogOut" }] },
];

function withActive(items: SideNavItemData[], active: NorthwindNavId): SideNavItemData[] {
  return items.map((item) =>
    item.items?.length
      ? { ...item, active: false, items: withActive(item.items, active) }
      : { ...item, active: item.id === active },
  );
}

/**
 * The dashboard's Northwind shell (Quick actions, Notifications, nav, account; the workspace
 * switcher in the Drawer) on a single SideNav (inset layout, closed to an icon rail by default), with a Settings row added and `active` as the current row, so every pattern preview reads as
 * one product. Pass it whole to AppShellPattern, or to a pattern's `shell` prop.
 */
export function northwindShell(active: NorthwindNavId): Omit<AppShellPatternProps, "children"> {
  const nav = DASHBOARD_DEMO_SHELL.nav as AppShellNav;
  return {
    ...DASHBOARD_DEMO_SHELL,
    // layout inset (AppShellPattern's default, from DASHBOARD_DEMO_SHELL): the rail and the page panel
    // sit space-inset-md in from every edge and space-inset-md apart, as in the SideNav preview.
    // The rail starts closed (icons, each named in a Tooltip); the Toggle opens it, remembered for the session.
    defaultCollapsed: true,
    // The app-shell example's logo, as on the dashboard.
    workspace: { ...(DASHBOARD_DEMO_SHELL.workspace as AppShellWorkspace), mark: <DemoLogo /> },
    // Maya with a local photo (public/faces), online, her email as the second line, and the profile menu.
    account: {
      ...(DASHBOARD_DEMO_SHELL.account as AppShellAccount),
      secondary: "maya@northwind.example",
      src: "/faces/maya-chen.jpg",
      presence: "online",
      menu: PROFILE_MENU,
    },
    nav: {
      ...nav,
      // The playground's one nav: one column that closes to an icon rail; Billing is a disclosure
      // (a flyout on the closed rail).
      variant: "single",
      markIcon: <DemoLogo onBrand />,
      items: withActive([...(nav.items ?? []), SETTINGS_ROW], active),
    },
  };
}

/**
 * A pattern that has no page frame of its own, on a Northwind page: the shell, then the
 * dashboard's frame (sticky page header with title, one-line subtitle and actions, then content).
 */
export function NorthwindPage({
  active,
  title,
  subtitle,
  actions,
  children,
}: {
  active: NorthwindNavId;
  title: string;
  subtitle: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <AppShellPattern {...northwindShell(active)}>
      <main className="layout-canvas layout-canvas--sticky-header">
        <div className="layout-header">
          <PageHeader title={title} subtitle={subtitle} actions={actions} />
        </div>
        <div className="layout-content">{children}</div>
      </main>
    </AppShellPattern>
  );
}
