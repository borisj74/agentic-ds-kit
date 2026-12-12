"use client";

import { useEffect, useState } from "react";
import {
  AppHeader,
  Avatar,
  Badge,
  Button,
  Empty,
  ListView,
  PageHeader,
  Select,
  SideNavBrand,
  SideNavHeader,
  SideNavItem,
  SideNavNav,
  SideNavRoot,
  SideNavSection,
  SideNavSlot,
  Timeline,
} from "agentic-ds-kit";
import { Bot } from "lucide-react";
import type { CommandGroup, DropdownMenuGroup, NotificationItem, SideNavGroup, SideNavItemData } from "agentic-ds-kit";
import styles from "./AppShellDemo.module.css";
import { AppShellPattern, useAppShell, type AppShellNavPlacement } from "../../packages/kit/patterns/AppShellPattern";

export const NAV_ITEMS: SideNavItemData[] = [
  { id: "overview", label: "Overview", icon: "LayoutDashboard" },
  { id: "invoices", label: "Invoices", icon: "FileText" },
  { id: "customers", label: "Customers", icon: "Users" },
  { id: "agents", label: "Agents", icon: Bot },
  { id: "approvals", label: "Approvals", icon: "Inbox", badge: "4" },
  { id: "reports", label: "Reports", icon: "ChartLine" },
];

export const PROJECTS: SideNavItemData[] = [
  { id: "december-close", label: "December close", icon: "Folder" },
  { id: "retry-rules", label: "Retry rules", icon: "Folder" },
  { id: "tax-filing", label: "Tax filing", icon: "Folder" },
];

/** One line under each page title: what the page is about right now. */
const PAGE_SUBTITLES: Record<string, string> = {
  overview: "December close · 9 days left",
  invoices: "214 open · 12 overdue",
  customers: "1,380 accounts · 6 at risk",
  agents: "4 agents running · 1 paused",
  approvals: "4 waiting on you",
  reports: "Last refreshed 08:15",
  "december-close": "9 days left · 31 of 40 tasks done",
  "retry-rules": "3 rules · last change Tuesday",
  "tax-filing": "Q4 filing due 31 January",
};

export const ACCOUNT_MENU: DropdownMenuGroup[] = [
  {
    items: [
      { id: "settings", label: "Settings", icon: "Settings" },
      {
        id: "theme",
        label: "Theme",
        icon: "Moon",
        submenu: [
          {
            items: [
              { id: "theme-light", label: "Light" },
              { id: "theme-dark", label: "Dark" },
              { id: "theme-system", label: "Match device", selected: true },
            ],
          },
        ],
      },
    ],
  },
  { items: [{ id: "sign-out", label: "Sign out", icon: "LogOut" }] },
];

const PANEL_TABS = [
  {
    id: "details",
    label: "Details",
    content: (
      <ListView
        label="Details"
        size="sm"
        items={[
          { id: "owner", primary: "Owner", secondary: "Priya Nair" },
          { id: "state", primary: "State", secondary: "In review", badge: "2 open", badgeTone: "info" },
          { id: "updated", primary: "Last change", secondary: "Today, 09:40" },
        ]}
      />
    ),
  },
  {
    id: "activity",
    label: "Activity",
    content: (
      <Timeline
        label="Activity"
        items={[
          { id: "a1", status: "now", title: "Dunning run sent 38 reminders", body: "Waiting on 2 replies" },
          { id: "a2", status: "next", title: "Priya approved the credit note", body: "Northwind Labs, $1,240" },
          { id: "a3", status: "later", title: "December close opened" },
        ]}
      />
    ),
  },
];

export const NOTIFICATIONS: NotificationItem[] = [
  { id: "n1", title: "Dunning run finished: 38 reminders sent", body: "2 bounced", createdAt: "08:15", read: false, icon: "CircleCheck" },
  { id: "n2", title: "Card retries paused for Northwind Labs", body: "Retry limit reached", createdAt: "Yesterday", read: false, icon: "TriangleAlert" },
  { id: "n3", title: "Sam Ortiz joined Ledgerline", createdAt: "Mon", read: true, icon: "User" },
];

export const REQUESTS: NotificationItem[] = [
  { id: "r1", title: "Sam asked you to approve a $1,240 credit note", createdAt: "09:40", read: false, icon: "MessageSquare" },
];

export const WORKSPACE_MENU: DropdownMenuGroup[] = [
  {
    heading: "Workspaces",
    items: [
      { id: "ledgerline", label: "Ledgerline", selected: true },
      { id: "northwind", label: "Northwind Labs" },
    ],
  },
  { items: [{ id: "new-workspace", label: "Create workspace", icon: "Plus" }] },
];

type ShellView = "inset" | "flat" | "collapsed" | "panel" | "drawer";

export const COMMANDS: CommandGroup[] = [
  {
    heading: "Go to",
    items: [
      ...NAV_ITEMS.map((item) => ({ id: item.id, label: item.label, icon: item.icon })),
      ...PROJECTS.map((item) => ({ id: item.id, label: item.label, icon: item.icon })),
    ],
  },
  {
    heading: "Actions",
    items: [
      { id: "new-invoice", label: "New invoice", icon: "Plus" },
      { id: "new-project", label: "New project", icon: "Plus" },
      { id: "invite", label: "Invite a teammate", icon: "User" },
    ],
  },
];

/**
 * Demo logo: a placeholder mark from PrebuiltUI's free logo set (prebuiltui.com/logos), drawn
 * in currentColor so it takes the kit brand colour (--icon-brand), or the on-brand colour on the
 * brand fill when it is the nav mark. Passed through the `logo` / `mark` slots at --space-5.
 */
export function DemoLogo({ onBrand = false }: { onBrand?: boolean }) {
  return (
    <svg
      viewBox="0 0 63 59"
      aria-hidden="true"
      focusable="false"
      fill="currentColor"
      style={{
        display: "block",
        height: onBrand ? "var(--space-4)" : "var(--space-5)",
        width: "auto",
        color: onBrand ? "currentColor" : "var(--icon-brand)",
      }}
    >
      <path d="M27.7696 33.9423L19.6599 20.6719L9.82994 38.4886L0 56.3054H15.7279L27.7696 33.9423Z" />
      <path d="M29.4812 1.44167L22.3329 16.7865L46.3377 56.2469L62.666 56.2469L29.4812 1.44167Z" />
    </svg>
  );
}

/** Opens the nav Drawer on narrow screens, so the mobile view shows it. */
function OpenDrawerOnNarrow() {
  const shell = useAppShell();
  const narrow = shell?.narrow;
  const openNav = shell?.openNav;
  useEffect(() => {
    if (narrow) openNav?.();
  }, [narrow]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

/**
 * The page inside the shell: a PageHeader that names the page and holds its one primary Button
 * (full width on narrow screens), then a bare Empty where the page's content goes.
 */
function DemoPage({ title, subtitle, icon, panel = false }: { title: string; subtitle?: string; icon?: SideNavItemData["icon"]; panel?: boolean }) {
  const narrow = useAppShell()?.narrow ?? false;
  const primary = (
    <Button appearance="solid" mode="primary" size="md" iconStart="Plus" block={narrow}>
      New invoice
    </Button>
  );
  return (
    <>
      <div className="layout-header">
        <PageHeader
          title={title}
          subtitle={subtitle}
          actions={
            narrow && !panel ? undefined : (
              <>
                {panel ? <AppShellPattern.PanelToggle ariaLabel="Context" /> : null}
                {narrow ? null : primary}
              </>
            )
          }
        />
        {/* Narrow: the title row wraps and the one primary Button takes its own full-width line. */}
        {narrow ? primary : null}
      </div>
      <div className={`layout-content ${styles.body}`}>
        <Empty
          size="lg"
          title="Your page goes here"
          description="Swap this for your page. The shell keeps the nav; the page keeps its one primary action."
          icon={icon}
        />
      </div>
    </>
  );
}

/**
 * Responsive app shell in the playground browser frame, from props: header, nav, a Projects
 * group, the account menu, and an optional work panel. Narrow the window below 64rem to swap
 * SideNav for the Menu button and left Drawer.
 */
function AppShellDefault({ view }: { view: ShellView }) {
  const [page, setPage] = useState("overview");
  const [collapsed, setCollapsed] = useState(view === "collapsed");

  const bind = (items: SideNavItemData[]) =>
    items.map((item) => ({ ...item, active: item.id === page, onClick: () => setPage(item.id) }));
  const current = [...NAV_ITEMS, ...PROJECTS].find((item) => item.id === page) ?? NAV_ITEMS[0];

  // Flat (and its collapsed and mobile views) uses the flat look; every view is sidebar-led, with
  // no top bar when wide, so the page starts at the top inset.
  const flat = view === "flat" || view === "collapsed" || view === "drawer";
  const [notes, setNotes] = useState({ notifications: NOTIFICATIONS, requests: REQUESTS });
  const markRead = (tab: string, id: string) =>
    setNotes((all) => ({
      ...all,
      [tab]: all[tab as keyof typeof all].map((item) => (item.id === id ? { ...item, read: true } : item)),
    }));

  return (
    <AppShellPattern
      className="layout-shell--viewport"
      layout={flat ? "flat" : "inset"}
      collapsed={view === "collapsed" ? collapsed : undefined}
      onCollapsedChange={view === "collapsed" ? setCollapsed : undefined}
      notifications={{
        tabs: [
          { id: "notifications", label: "Notifications", items: notes.notifications },
          { id: "requests", label: "Requests", items: notes.requests, emptyTitle: "No requests", emptyDescription: "Review and approval asks land here." },
        ],
        onItemClick: markRead,
        onSettings: () => setPage("overview"),
      }}
      workspace={{ name: "Ledgerline", mark: <DemoLogo />, menu: WORKSPACE_MENU }}
      nav={{ title: "Ledgerline", markIcon: <DemoLogo onBrand />, items: bind(NAV_ITEMS) }}
      subtitle="Billing ops"
      search={{ groups: COMMANDS, onSelect: (id) => setPage(id.startsWith("new-") || id === "invite" ? page : id) }}
      projects={{ items: bind(PROJECTS), onNew: () => setPage("overview") }}
      account={{ name: "Priya Nair", secondary: "Finance lead", initials: "PN", menu: ACCOUNT_MENU }}
      workPanel={view === "panel" || view === "drawer" ? { title: "Context", tabs: PANEL_TABS, defaultOpen: view === "panel" } : undefined}
    >
      {view === "drawer" ? <OpenDrawerOnNarrow /> : null}
      <main className="layout-canvas">
        <DemoPage title={current.label} subtitle={PAGE_SUBTITLES[current.id]} icon={current.icon} panel={view === "panel"} />
      </main>
    </AppShellPattern>
  );
}

const CUSTOM_GROUPS: SideNavGroup[] = [
  {
    label: "Work",
    items: [
      { id: "overview", label: "Overview", icon: "LayoutDashboard" },
      { id: "invoices", label: "Invoices", icon: "FileText", badge: "12" },
      { id: "approvals", label: "Approvals", icon: "Inbox", badge: "4" },
    ],
  },
  {
    label: "Library",
    items: [
      { id: "customers", label: "Customers", icon: "Users" },
      { id: "reports", label: "Reports", icon: "ChartLine" },
    ],
  },
];

const CUSTOM_ITEMS = CUSTOM_GROUPS.flatMap((group) => group.items);

const WORKSPACES = [
  { value: "ledgerline", label: "Ledgerline" },
  { value: "northwind", label: "Northwind Labs" },
];

/**
 * Built nav from the SideNav compose parts (named exports, so a Server Component could render it too).
 * One nav adapts to where the shell renders it: flush in the rail, forced open in the Drawer.
 */
function CustomNav({ page, onPick }: { page: string; onPick: (id: string) => void }) {
  const shell = useAppShell();
  const inDrawer = shell?.navPlacement === "drawer";

  return (
    <SideNavRoot aria-label="Ledgerline" radius={inDrawer ? "md" : "none"} open>
      <SideNavSlot>
        <Select id={inDrawer ? "shell-ws-drawer" : "shell-ws"} size="sm" ariaLabel="Workspace" defaultValue="ledgerline" options={WORKSPACES} />
      </SideNavSlot>
      <SideNavNav>
        {CUSTOM_GROUPS.map((group) => (
          <SideNavSection key={group.label} label={group.label}>
            {group.items.map((item) => (
              <SideNavItem
                key={item.id}
                label={item.label}
                icon={item.icon}
                badge={item.badge}
                active={item.id === page}
                onClick={() => onPick(item.id)}
              />
            ))}
          </SideNavSection>
        ))}
      </SideNavNav>
    </SideNavRoot>
  );
}

/**
 * The same shell with chrome built from compose parts: AppHeader.Root with a Beta Badge
 * and Avatar, and a grouped nav from the SideNav compose parts with a workspace Select.
 */
function AppShellCustom() {
  const [page, setPage] = useState("overview");
  const [query, setQuery] = useState("");
  const current = CUSTOM_ITEMS.find((item) => item.id === page) ?? CUSTOM_ITEMS[0];

  return (
    <>
      <AppShellPattern
        className="layout-shell--viewport"
        navLabel="Ledgerline"
        header={
          <AppHeader.Root ariaLabel="Ledgerline">
            <AppHeader.Brand
              logo={
                <AppShellPattern.MenuButton>
                  <AppHeader.Mark>L</AppHeader.Mark>
                </AppShellPattern.MenuButton>
              }
            >
              <AppHeader.Title>Ledgerline</AppHeader.Title>
              <Badge tone="info" size="sm">Beta</Badge>
            </AppHeader.Brand>
            <AppHeader.Search placeholder="Search invoices" shortcut="⌘K" value={query} onSearch={setQuery} />
            <AppHeader.Actions>
              <Button appearance="ghost" mode="neutral" size="sm" iconStart="CircleHelp" ariaLabel="Help" />
              <Avatar name="Priya Nair" size="sm" />
            </AppHeader.Actions>
          </AppHeader.Root>
        }
        nav={<CustomNav page={page} onPick={setPage} />}
      >
        <div className="layout-canvas">
          <DemoPage title={current.label} subtitle={PAGE_SUBTITLES[current.id]} icon={current.icon} />
        </div>
      </AppShellPattern>
      </>
  );
}

/**
 * Header-less nav built from compose parts, taking its placement from the shell's nav function.
 * With no top bar it shows its own brand in the wide rail; in the Drawer it drops the header.
 */
function BrandedNav({ placement, page, onPick }: { placement: AppShellNavPlacement; page: string; onPick: (id: string) => void }) {
  const shell = useAppShell();
  const inDrawer = placement === "drawer";
  const showBrand = !inDrawer && !shell?.hasHeader;

  return (
    <SideNavRoot aria-label="Ledgerline" radius={inDrawer ? "md" : "none"} open>
      {showBrand ? (
        <SideNavHeader>
          <SideNavBrand title="Ledgerline" markIcon={<DemoLogo onBrand />} />
        </SideNavHeader>
      ) : null}
      <SideNavNav>
        {CUSTOM_GROUPS.map((group) => (
          <SideNavSection key={group.label} label={group.label}>
            {group.items.map((item) => (
              <SideNavItem
                key={item.id}
                label={item.label}
                icon={item.icon}
                badge={item.badge}
                active={item.id === page}
                onClick={() => onPick(item.id)}
              />
            ))}
          </SideNavSection>
        ))}
      </SideNavNav>
    </SideNavRoot>
  );
}

/**
 * No header and a built nav (a function of placement). The shell cannot read a mark from a
 * built nav, so `markIcon` on the shell gives the default narrow top bar its brand.
 */
function AppShellBuiltNav() {
  const [page, setPage] = useState("overview");
  const current = CUSTOM_ITEMS.find((item) => item.id === page) ?? CUSTOM_ITEMS[0];

  return (
    <>
      <AppShellPattern
        className="layout-shell--viewport"
        navLabel="Ledgerline"
        markIcon={<DemoLogo onBrand />}
        nav={(placement) => <BrandedNav placement={placement} page={page} onPick={setPage} />}
      >
        <div className="layout-canvas">
          <DemoPage title={current.label} subtitle={PAGE_SUBTITLES[current.id]} icon={current.icon} />
        </div>
      </AppShellPattern>
      </>
  );
}

const SHELL_VIEWS: ShellView[] = ["inset", "flat", "collapsed", "panel", "drawer"];

/** The app-shell example as a full screen. `view`: a props view (flat, inset, collapsed, panel, drawer), custom (built chrome) or built-nav (no header). */
export function AppShellScreen({ view = "inset" }: { view?: string }) {
  if (view === "custom") return <AppShellCustom />;
  if (view === "built-nav") return <AppShellBuiltNav />;
  return <AppShellDefault view={SHELL_VIEWS.includes(view as ShellView) ? (view as ShellView) : "inset"} />;
}
