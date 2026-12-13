"use client";

import { createContext, useContext, useEffect, useId, useMemo, useState, type ReactNode } from "react";
import {
  Alert,
  Avatar,
  Button,
  Command,
  Drawer,
  DropdownMenu,
  IconButton,
  Input,
  Link,
  Modal,
  Progress,
  Select,
  SideNav,
  Tooltip,
  useSideNav,
} from "agentic-ds-kit";
import type { CommandGroup, SideNavGroup, SideNavItemData, SideNavProps, SideNavRadius, SideNavSide } from "agentic-ds-kit";
import contract from "agentic-ds-kit/contracts/sidenav.json";
import { CodeBlock } from "./CodeBlock";
import { CssVarsTable } from "./CssVarsTable";
import styles from "./ComponentDoc.module.css";
import demo from "./SideNavDoc.module.css";
import { DocTabList } from "./DocTabList";
import { DocNotes } from "./DocNotes";
import { DemoLogo } from "../_components/AppShellDemo";

const H = "/components#sidenav";

const GROUPS: SideNavGroup[] = [
  {
    label: "Workspace",
    items: [
      { id: "overview", label: "Overview", href: H, icon: "House", active: true },
      { id: "activity", label: "Activity", href: H, icon: "ChartBar" },
      { id: "inbox", label: "Inbox", href: H, icon: "Mail", badge: "7" },
    ],
  },
  {
    label: "Sprint 24",
    items: [
      {
        id: "projects",
        label: "Projects",
        icon: "Folder",
        badge: "4",
        items: [
          { id: "launch-brief", label: "Launch brief", href: H, icon: "File" },
          { id: "qa-checklist", label: "QA checklist", href: H, icon: "CircleCheck" },
          { id: "release-notes", label: "Release notes", href: H, icon: "File" },
        ],
      },
      { id: "tasks", label: "Open tasks", href: H, icon: "Check", badge: "18" },
      { id: "insights", label: "Insights", href: H, icon: "Sparkles" },
      { id: "launches", label: "Launches", href: H, icon: "Rocket" },
      {
        id: "resources",
        label: "Resources",
        icon: "Layers",
        items: [
          { id: "support-macros", label: "Support macros", href: H, icon: "File" },
          { id: "research", label: "User research", href: H, icon: "User" },
        ],
      },
    ],
  },
  {
    label: "Tags",
    items: [
      { id: "tag-important", label: "Important", href: H, icon: "TriangleAlert", badge: "3" },
      { id: "tag-at-risk", label: "At risk", href: H, icon: "Info", badge: "5" },
      { id: "tag-shipped", label: "Shipped", href: H, icon: "CircleCheck", badge: "12" },
    ],
  },
];

const FOOTER: SideNavItemData[] = [
  { id: "invite", label: "Invite members", href: H, icon: "CirclePlus" },
  { id: "settings", label: "Settings", href: H, icon: "Settings" },
];

/* Full nav: the layout of a typical product sidebar, built from kit parts and tokens. */
const FULL_ITEMS: SideNavItemData[] = [
  { id: "home", label: "Home", href: H, icon: "House" },
  {
    id: "dashboard",
    label: "Dashboard",
    icon: "ChartBar",
    items: [
      { id: "overview", label: "Overview", href: H, active: true },
      { id: "notifications", label: "Notifications", href: H, badge: "10" },
      { id: "analytics", label: "Analytics", href: H },
      { id: "saved-reports", label: "Saved reports", href: H },
    ],
  },
  {
    id: "projects",
    label: "Projects",
    icon: "Folder",
    items: [
      { id: "all-projects", label: "View all", href: H, badge: "18" },
      { id: "recent", label: "Recent", href: H, badge: "8" },
      { id: "favorites", label: "Favorites", href: H },
    ],
  },
  { id: "tasks", label: "Tasks", href: H, icon: "CircleCheck", badge: "8" },
  { id: "reporting", label: "Reporting", href: H, icon: "ChartLine" },
  { id: "users", label: "Users", href: H, icon: "Users" },
];

const FULL_FOOTER: SideNavItemData[] = [
  { id: "support", label: "Support", href: H, icon: "CircleHelp", badge: "Online" },
  { id: "full-settings", label: "Settings", href: H, icon: "Settings" },
];

const FULL_ACCOUNT: SideNavProps["account"] = {
  name: "Olivia Rhye",
  secondary: "olivia@acme.example",
  presence: "online",
  action: { label: "Log out", onClick: () => {} },
};

/* One Command menu for the examples' search: the field, the rail Button and ⌘K / Ctrl+K open it. */
const SEARCH_GROUPS: CommandGroup[] = [
  {
    heading: "Pages",
    items: [
      { id: "home", label: "Home", icon: "House" },
      { id: "overview", label: "Dashboard overview", icon: "ChartBar" },
      { id: "projects", label: "Projects", icon: "Folder" },
    ],
  },
  { heading: "Actions", items: [{ id: "invite", label: "Invite members", icon: "CirclePlus" }] },
];

const DocSearchContext = createContext<{ open: () => void }>({ open: () => {} });

function DocSearch({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && !event.altKey && !event.shiftKey && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((value) => !value);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const value = useMemo(() => ({ open: () => setOpen(true) }), []);
  return (
    <DocSearchContext.Provider value={value}>
      {children}
      <Modal open={open} title="Search" onClose={() => setOpen(false)}>
        <Command placeholder="Search pages and actions" groups={SEARCH_GROUPS} onSelect={() => setOpen(false)} />
      </Modal>
    </DocSearchContext.Provider>
  );
}

/** Open nav: a read-only search field. Closed rail: one icon Button on the icon axis, named in a Tooltip. */
function NavSearch() {
  const { rail } = useSideNav();
  const search = useContext(DocSearchContext);
  const id = useId();
  if (rail) {
    return (
      <Tooltip content="Search ⌘K" placement="right">
        <Button
          appearance="ghost"
          mode="neutral"
          size="sm"
          iconStart="Search"
          ariaLabel="Search"
          aria-haspopup="dialog"
          aria-keyshortcuts="Meta+K Control+K"
          onClick={search.open}
        />
      </Tooltip>
    );
  }
  return (
    <Input
      id={id}
      type="search"
      size="sm"
      iconStart="Search"
      placeholder="Search"
      ariaLabel="Search"
      end="⌘K"
      readOnly
      aria-haspopup="dialog"
      aria-keyshortcuts="Meta+K Control+K"
      onClick={search.open}
      onKeyDown={(event) => {
        const typed = event.key.length === 1 && !event.metaKey && !event.ctrlKey && !event.altKey;
        if (event.key === "Enter" || typed) {
          event.preventDefault();
          search.open();
        }
      }}
    />
  );
}

/**
 * Usage card from kit pieces on a soft fill (surface-muted, no border; Card has no fill option):
 * ring and dismiss in one row, title and text, then two text actions on one baseline.
 */
function UsageCard() {
  const [shown, setShown] = useState(true);
  const titleId = useId();
  if (!shown) return null;
  return (
    <div role="group" aria-labelledby={titleId} className={demo.usageCard}>
      <div className={demo.usage}>
        <div className={demo.usageTop}>
          <Progress shape="circle" size="sm" value={80} showValue ariaLabel="Storage used" />
          <IconButton icon="X" ariaLabel="Dismiss" appearance="ghost" mode="neutral" size="sm" onClick={() => setShown(false)} />
        </div>
        <div className={demo.usageCopy}>
          <h3 id={titleId} className={demo.usageTitle}>
            Used space
          </h3>
          <p className={demo.usageBody}>Your team has used 80% of its storage. Need more?</p>
        </div>
        <div className={demo.usageActions}>
          <Button className={demo.usageDismiss} appearance="ghost" mode="neutral" size="sm" onClick={() => setShown(false)}>
            Dismiss
          </Button>
          <Link href={H} variant="standalone">
            Upgrade plan
          </Link>
        </div>
      </div>
    </div>
  );
}

function navItem(item: SideNavItemData): ReactNode {
  return (
    <SideNav.Item key={item.id} label={item.label} icon={item.icon} badge={item.badge} active={item.active} href={item.href}>
      {item.items?.map(navItem)}
    </SideNav.Item>
  );
}

/**
 * The four examples' nav, from compose parts: the search sits in a keepOnRail Slot so it stays on
 * the closed rail as an icon Button; the usage card is a plain Slot, which collapses there.
 */
function FullBar({
  defaultOpen,
  variant,
  showHeader = true,
}: {
  defaultOpen?: boolean;
  variant?: SideNavProps["variant"];
  showHeader?: boolean;
}) {
  return (
    <SideNav.Root aria-label="Acme" variant={variant} defaultOpen={defaultOpen}>
      {showHeader ? (
        <SideNav.Header>
          <SideNav.Brand title="Acme" markIcon="Layers" />
          <SideNav.Toggle />
        </SideNav.Header>
      ) : null}
      <SideNav.Slot keepOnRail>
        <NavSearch />
      </SideNav.Slot>
      <SideNav.Nav>
        <SideNav.Section>{FULL_ITEMS.map(navItem)}</SideNav.Section>
      </SideNav.Nav>
      <SideNav.Slot placement="after">
        <UsageCard />
      </SideNav.Slot>
      <SideNav.Footer>
        <SideNav.Section>{FULL_FOOTER.map(navItem)}</SideNav.Section>
        <SideNav.Account {...FULL_ACCOUNT!} />
      </SideNav.Footer>
      {variant === "rail-subnav" ? <SideNav.SubNav /> : null}
    </SideNav.Root>
  );
}

const FULL_CODE = `<SideNav.Root aria-label="Acme">
  <SideNav.Header>
    <SideNav.Brand title="Acme" markIcon="Layers" />
    <SideNav.Toggle />
  </SideNav.Header>
  <SideNav.Slot keepOnRail>
    <NavSearch />{/* open: read-only search Input (⌘K); closed rail: icon Button, Tooltip "Search ⌘K" */}
  </SideNav.Slot>
  <SideNav.Nav>
    <SideNav.Section>{items}</SideNav.Section>{/* Dashboard has children; Tasks badge "8" is a Count */}
  </SideNav.Nav>
  <SideNav.Slot placement="after">
    <div role="group" aria-labelledby="usage-title" className="usageCard">{/* surface-muted fill, no border */}
      {/* Progress circle + IconButton X in one row, h3#usage-title and text, Dismiss and Upgrade plan */}
    </div>
  </SideNav.Slot>
  <SideNav.Footer>
    <SideNav.Section>
      <SideNav.Item label="Support" icon="CircleHelp" badge="Online" />{/* text badge: kit Badge */}
      <SideNav.Item label="Settings" icon="Settings" />
    </SideNav.Section>
    <SideNav.Account name="Olivia Rhye" secondary="olivia@acme.example" presence="online" />
  </SideNav.Footer>
</SideNav.Root>`;

const FULL_COLLAPSED_CODE = `<SideNav.Root aria-label="Acme" defaultOpen={false}>…same parts…</SideNav.Root>`;

const RAIL_SUBNAV_CODE = `<SideNav.Root aria-label="Acme" variant="rail-subnav">
  <SideNav.Header><SideNav.Brand title="Acme" markIcon="Layers" /></SideNav.Header>
  <SideNav.Slot keepOnRail><NavSearch /></SideNav.Slot>
  <SideNav.Nav>…</SideNav.Nav>
  <SideNav.Footer>…</SideNav.Footer>
  <SideNav.SubNav />{/* direct child of Root */}
</SideNav.Root>

// Preset: <SideNav title="Acme" variant="rail-subnav" items={items} footer={footer} account={account} />`;

const MOBILE_CODE = `<Button appearance="ghost" mode="neutral" iconStart="Menu" ariaLabel="Open navigation" onClick={() => setOpen(true)} />
<Drawer open={open} title="Acme" side="left" size="sm" onClose={() => setOpen(false)}>
  <SideNav.Root aria-label="Acme" variant="rail-subnav">…same parts, no Header…</SideNav.Root>
</Drawer>`;

function MobileDemo() {
  const [open, setOpen] = useState(false);
  const search = useContext(DocSearchContext);
  // The field closes the Drawer first, then opens the search menu.
  const value = useMemo(
    () => ({
      open: () => {
        setOpen(false);
        search.open();
      },
    }),
    [search],
  );
  return (
    <div className={demo.main}>
      <Button appearance="outline" mode="neutral" iconStart="Menu" onClick={() => setOpen(true)}>
        Open navigation
      </Button>
      <Drawer open={open} title="Acme" side="left" size="sm" onClose={() => setOpen(false)}>
        <DocSearchContext.Provider value={value}>
          <FullBar showHeader={false} variant="rail-subnav" />
        </DocSearchContext.Provider>
      </Drawer>
    </div>
  );
}

function masterCode() {
  return [
    "<SideNav",
    '  title="Agentix"',
    "  markIcon={<Logo />}",
    '  markSurface="none"',
    "  open={open}",
    "  onOpenChange={setOpen}",
    "  groups={groups}",
    "  footer={footer}",
    "/>",
  ].join("\n");
}

const SURFACE_CODE = `// none: the bare logo in brand colour on the rail surface
<SideNav title="Agentix" markIcon={<Logo />} markSurface="none" groups={groups} footer={footer} />

// brand (default): the filled tile, with the logo in the on-brand colour
<SideNav title="Agentix" markIcon={<Logo onBrand />} markSurface="brand" groups={groups} footer={footer} />`;

const CLOSED_CODE = `<SideNav title="Agentix" mark="A" defaultOpen={false} groups={groups} footer={footer} />`;

const RIGHT_CODE = `<SideNav title="Agentix" mark="A" side="right" groups={groups} footer={footer} />`;

const FLUSH_CODE = `<SideNav title="Agentix" mark="A" showHeader={false} radius="none" groups={groups} footer={footer} />`;

const SLOTS_CODE = `<SideNav
  title="Agentix"
  groups={groups}
  header={
    <Select id="workspace" size="sm" ariaLabel="Workspace" defaultValue="agentix" options={workspaces} />
  }
  beforeGroups={<Button appearance="outline" mode="neutral" size="sm" iconStart="Plus">New project</Button>}
  afterGroups={<Alert variant="info" title="Trial">5 days left.</Alert>}
  footer={
    <div className="account">
      <Avatar name="Maya Chen" size="sm" />
      <span>Maya Chen</span>
    </div>
  }
  renderItem={(item, node) =>
    item.badge ? <Tooltip content={\`\${item.badge} new\`} placement="right">{node}</Tooltip> : node
  }
/>`;

const WORKSPACES = [
  { value: "agentix", label: "Agentix" },
  { value: "northwind", label: "Northwind" },
];

function SlotsBar() {
  return (
    <SideNav
      title="Agentix"
      groups={GROUPS.slice(0, 1)}
      header={<Select id="sidenav-workspace" size="sm" ariaLabel="Workspace" defaultValue="agentix" options={WORKSPACES} />}
      beforeGroups={
        <Button appearance="outline" mode="neutral" size="sm" iconStart="Plus">
          New project
        </Button>
      }
      afterGroups={
        <Alert variant="info" title="Trial">
          5 days left.
        </Alert>
      }
      footer={
        <div className={demo.account}>
          <Avatar name="Maya Chen" size="sm" />
          <span className={demo.accountName}>Maya Chen</span>
        </div>
      }
      renderItem={(item, node) =>
        item.badge ? (
          <Tooltip content={`${item.badge} new`} placement="right">
            {node}
          </Tooltip>
        ) : (
          node
        )
      }
    />
  );
}

const ACCOUNT_CODE = `<SideNav
  title="nVoice"
  markIcon="Receipt"
  groups={groups}
  footer={[{ id: "settings", label: "Settings", href: "/settings", icon: "Settings" }]}
  account={{
    name: "Olivia Rhye",
    secondary: "olivia.rhye@accounts.untitledui.com",
    action: { label: "Log out", icon: "LogOut", onClick: logOut },
  }}
/>`;

function AccountBar({ defaultOpen }: { defaultOpen?: boolean }) {
  return (
    <SideNav
      title="nVoice"
      markIcon="Receipt"
      defaultOpen={defaultOpen}
      groups={GROUPS.slice(0, 1)}
      footer={[{ id: "settings", label: "Settings", href: H, icon: "Settings" }]}
      account={{
        name: "Olivia Rhye",
        secondary: "olivia.rhye@accounts.untitledui.com",
        action: { label: "Log out", icon: "LogOut", onClick: () => {} },
      }}
    />
  );
}

const DRAWER_CODE = `<Drawer open={open} title="Navigation" side="left" size="sm" onClose={() => setOpen(false)}>
  <SideNav title="Agentix" showHeader={false} groups={groups} footer={footer} account={account} />
</Drawer>`;

function DrawerDemo() {
  const [open, setOpen] = useState(false);
  return (
    <div className={demo.main}>
      <Button appearance="outline" mode="neutral" iconStart="Menu" onClick={() => setOpen(true)}>
        Open navigation
      </Button>
      <Drawer open={open} title="Navigation" side="left" size="sm" onClose={() => setOpen(false)}>
        <SideNav
          title="Agentix"
          showHeader={false}
          groups={GROUPS}
          footer={FOOTER}
          account={{ name: "Maya Chen", secondary: "maya.chen@agentix.example", action: { label: "Log out", onClick: () => setOpen(false) } }}
        />
      </Drawer>
    </div>
  );
}

const COMPOSE_CODE = `<SideNav.Root aria-label="Agentix">
  <SideNav.Header>
    <SideNav.Brand title="Agentix" />
    <SideNav.Toggle />
  </SideNav.Header>

  <SideNav.Slot>
    <DropdownMenu
      triggerStyle="field"
      size="sm"
      ariaLabel="Workspace"
      trigger={workspace.label}
      groups={[{ heading: "Workspaces", items: workspaces }]}
      onSelect={setWorkspace}
    />
  </SideNav.Slot>

  <SideNav.Slot keepOnRail>
    <SideNav.Section label="Pinned">
      <SideNav.Item label="Q4 roadmap" icon="Star" onClick={() => go("roadmap")} active={page === "roadmap"} />
    </SideNav.Section>
  </SideNav.Slot>

  <SideNav.Nav>
    <SideNav.Section label="Workspace">
      <SideNav.Item label="Overview" icon="House" onClick={() => go("overview")} active={page === "overview"} />
      <SideNav.Item label="Inbox" icon="Mail" badge="7" onClick={() => go("inbox")} active={page === "inbox"} />
    </SideNav.Section>
    <SideNav.Section label="Projects">
      <SideNav.Item label="Launch" icon="Folder" badge="2">
        <SideNav.Item label="Brief" icon="File" onClick={() => go("brief")} active={page === "brief"} />
        <SideNav.Item label="QA checklist" icon="CircleCheck" onClick={() => go("qa")} active={page === "qa"} />
      </SideNav.Item>
    </SideNav.Section>
  </SideNav.Nav>

  <SideNav.Footer>
    <SideNav.Section>
      <SideNav.Item label="Settings" icon="Settings" onClick={() => go("settings")} active={page === "settings"} />
    </SideNav.Section>
  </SideNav.Footer>
</SideNav.Root>`;

const COMPOSE_WORKSPACES = [
  { id: "agentix", label: "Agentix" },
  { id: "northwind", label: "Northwind" },
];

function ComposedBar() {
  const [page, setPage] = useState("overview");
  const [workspace, setWorkspace] = useState("agentix");
  const current = COMPOSE_WORKSPACES.find((w) => w.id === workspace) ?? COMPOSE_WORKSPACES[0];
  const row = (id: string, label: string, icon: string, badge?: string) => (
    <SideNav.Item label={label} icon={icon} badge={badge} active={page === id} onClick={() => setPage(id)} />
  );

  return (
    <SideNav.Root aria-label="Agentix">
      <SideNav.Header>
        <SideNav.Brand title="Agentix" />
        <SideNav.Toggle />
      </SideNav.Header>

      <SideNav.Slot>
        <DropdownMenu
          triggerStyle="field"
          size="sm"
          ariaLabel="Workspace"
          trigger={current.label}
          groups={[
            {
              heading: "Workspaces",
              items: COMPOSE_WORKSPACES.map((w) => ({ ...w, selected: w.id === workspace })),
            },
          ]}
          onSelect={setWorkspace}
        />
      </SideNav.Slot>

      <SideNav.Slot keepOnRail>
        <SideNav.Section label="Pinned">{row("roadmap", "Q4 roadmap", "Star")}</SideNav.Section>
      </SideNav.Slot>

      <SideNav.Nav>
        <SideNav.Section label="Workspace">
          {row("overview", "Overview", "House")}
          {row("inbox", "Inbox", "Mail", "7")}
        </SideNav.Section>
        <SideNav.Section label="Projects">
          <SideNav.Item label="Launch" icon="Folder" badge="2">
            {row("brief", "Brief", "File")}
            {row("qa", "QA checklist", "CircleCheck")}
          </SideNav.Item>
        </SideNav.Section>
      </SideNav.Nav>

      <SideNav.Footer>
        <SideNav.Section>{row("settings", "Settings", "Settings")}</SideNav.Section>
      </SideNav.Footer>
    </SideNav.Root>
  );
}

function MainPane() {
  return (
    <div className={demo.main}>
      <h2 className={demo.heading}>Overview</h2>
      <p className={demo.copy}>Workspace overview for the current team.</p>
    </div>
  );
}

function Shell({
  side,
  children,
}: {
  side: SideNavSide;
  children: ReactNode;
}) {
  return (
    <div className={`${demo.shell} ${side === "right" ? demo.shellRight : ""}`}>
      {children}
      <MainPane />
    </div>
  );
}

function DemoBar({
  open,
  onOpenChange,
  side,
  defaultOpen,
  showHeader,
  radius,
  logo,
}: {
  open?: boolean;
  onOpenChange?: (next: boolean) => void;
  side?: SideNavSide;
  defaultOpen?: boolean;
  showHeader?: boolean;
  radius?: SideNavRadius;
  /** The product logo: bare (markSurface none) or on the brand tile. Without it the letter mark A. */
  logo?: SideNavProps["markSurface"];
}) {
  return (
    <SideNav
      title="Agentix"
      mark="A"
      markIcon={logo ? <DemoLogo onBrand={logo === "brand"} /> : undefined}
      markSurface={logo}
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={onOpenChange}
      side={side}
      showHeader={showHeader}
      radius={radius}
      groups={GROUPS}
      footer={FOOTER}
    />
  );
}

const GLIDE_ROWS = [
  { id: "home", label: "Home", icon: "House" },
  { id: "inbox", label: "Inbox", icon: "Inbox" },
  { id: "projects", label: "Projects", icon: "Folder" },
  { id: "reports", label: "Reports", icon: "ChartBar" },
  { id: "settings", label: "Settings", icon: "Settings" },
] as const;

/** Rows select in place (onClick), so the current-page fill can glide between them. */
function GlideBar() {
  const [current, setCurrent] = useState<string>("home");
  return (
    <SideNav.Root aria-label="Glide demo">
      <SideNav.Header>
        <SideNav.Brand title="Acme" markIcon="Layers" />
        <SideNav.Toggle />
      </SideNav.Header>
      <SideNav.Nav>
        <SideNav.Section>
          {GLIDE_ROWS.map((row) => (
            <SideNav.Item
              key={row.id}
              label={row.label}
              icon={row.icon}
              active={row.id === current}
              onClick={() => setCurrent(row.id)}
            />
          ))}
        </SideNav.Section>
      </SideNav.Nav>
    </SideNav.Root>
  );
}

export function SideNavDoc() {
  const [tab, setTab] = useState<"preview" | "variants">("preview");
  const [open, setOpen] = useState(true);

  return (
    <div>
      <header className={styles.hero}>
        <h2 className={styles.heroTitle}>SideNav</h2>
        <p className={styles.lede}>
          Product app chrome side navigation. DocsNav is the docs catalog nav only. Drawer is the overlay panel.
        </p>
      </header>

      <section className={styles.master} aria-labelledby="sidenav-master">
        <div className={styles.masterHeader}>
          <h2 id="sidenav-master" className={styles.masterTitle}>
            Master
          </h2>
          <p className={styles.masterSummary}>
            Brand mark, icon items, counts, and a closeable rail. Stays in the layout.
          </p>
          <DocTabList value={tab} onChange={(id) => setTab(id as "preview" | "variants")} />
        </div>

        {tab === "preview" ? (
          <div role="tabpanel" aria-label="Preview">
            <div className={styles.layout}>
              <div className={demo.canvas}>
                <div className={demo.fill}>
                  <Shell side="left">
                    <DemoBar open={open} onOpenChange={setOpen} side="left" logo="none" />
                  </Shell>
                </div>
              </div>
            </div>
            <DocNotes>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Put SideNav next to the page. Pass groups of icon items with optional badges.
                  The panel icon closes. The brand mark reopens. Rail corners use
                  radius-surface-md, or radius-surface-lg with <code>radius=&quot;lg&quot;</code> to match an
                  inset page panel. Item hover, active, and focus fills use
                  radius-control-md. When
                  AppHeader already provides brand, pass <code>showHeader={"{false}"}</code> and{" "}
                  <code>radius=&quot;none&quot;</code> so the column sits flush. Use DocsNav for a docs
                  catalog. Use Drawer for a temporary overlay panel.
                </p>
                <p className={styles.usageBody}>
                  A badge of digits renders as a kit Count. A parent with children is a disclosure
                  with a chevron and never takes the page-active fill; the current leaf does. Pass{" "}
                  <code>expanded</code> and <code>onExpandedChange</code> to control it. Arrow Down
                  and Up move through the visible rows, Right opens a parent and Left closes it.
                </p>
              </div>
              <CodeBlock code={masterCode()} />
            </DocNotes>
            <CssVarsTable cssVars={contract.cssVars} selector={'.myNav { --sidenav-width: var(--layout-rail); }'} />
          </div>
        ) : (
          <DocSearch>
          <div className={styles.variants} role="tabpanel" aria-label="Variants">
            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Gliding highlight</h2>
              <div className={demo.exampleCanvas}>
                <div className={demo.fill}>
                  <Shell side="left">
                    <GlideBar />
                  </Shell>
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  On the open rail, hover the rows: the hover fill glides between them. Click a row: the current-page fill glides to it. Keyboard focus moves the hover fill the same way and the focus ring stays on the row. The closed rail keeps its icon chips. With reduced motion turned on, both fills jump with no slide.
                </p>
              </div>
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Full nav</h2>
              <div className={demo.exampleCanvas}>
                <div className={demo.fill}>
                  <Shell side="left">
                    <FullBar />
                  </Shell>
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Brand and a search field on top, rows with counts and one expandable section,
                  a usage card (kit Card with a Progress circle) in afterGroups, footer rows and the
                  account. A text badge such as Online renders as a kit Badge; digits stay a Count.
                  presence puts the Avatar&apos;s corner mark on the account and adds the word to the
                  name for screen readers. The current row takes a neutral grey fill with a brand icon.
                </p>
              </div>
              <CodeBlock code={FULL_CODE} />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Full nav, collapsed</h2>
              <div className={demo.exampleCanvas}>
                <div className={demo.fill}>
                  <Shell side="left">
                    <FullBar defaultOpen={false} />
                  </Shell>
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  The same nav closed to icons. Every row names itself in a kit Tooltip with its
                  count; Dashboard holds the current page, so it keeps the active chip and opens a
                  flyout of its rows. The search field and the usage card fade and leave the tab
                  order; the account shows its avatar, named with its presence.
                </p>
              </div>
              <CodeBlock code={FULL_COLLAPSED_CODE} />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Rail and sub-nav</h2>
              <div className={demo.exampleCanvas}>
                <div className={demo.fill}>
                  <Shell side="left">
                    <FullBar variant="rail-subnav" />
                  </Shell>
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  variant=&quot;rail-subnav&quot; keeps the rail as icons and shows the picked
                  parent&apos;s rows in a second column, SideNav.SubNav, named by its caption. The
                  parent holding the current page fills it first; picking another parent swaps it,
                  picking the open one again empties it. Right on a parent moves into the column,
                  Left comes back, and Up and Down stay in their column. There is no Toggle, and
                  beforeGroups and afterGroups are hidden as on a closed rail.
                </p>
              </div>
              <CodeBlock code={RAIL_SUBNAV_CODE} />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Mobile</h2>
              <div className={styles.exampleCanvas}>
                <MobileDemo />
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Below the breakpoint the same nav goes in a left kit Drawer behind a Menu Button.
                  Inside a Drawer every variant is one expanded column: rail-subnav parents become
                  disclosures, the Drawer traps focus, and Escape or a scrim click returns focus to
                  the Menu Button. The app-shell pattern does this for you.
                </p>
              </div>
              <CodeBlock code={MOBILE_CODE} />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Mark surface</h2>
              <div className={demo.exampleCanvas}>
                <div className={demo.fill}>
                  <Shell side="left">
                    <DemoBar defaultOpen={false} logo="none" />
                  </Shell>
                </div>
              </div>
              <div className={demo.exampleCanvas}>
                <div className={demo.fill}>
                  <Shell side="left">
                    <DemoBar defaultOpen={false} logo="brand" />
                  </Shell>
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  <code>markSurface=&quot;none&quot;</code> puts the product logo bare on the rail
                  surface, in brand colour, with no tile behind it. The default{" "}
                  <code>&quot;brand&quot;</code> keeps the filled brand tile: pass a letter, a Lucide
                  name or the logo in its on-brand colour. Either way the mark is centred on the icon
                  axis and reopens the closed rail.
                </p>
              </div>
              <CodeBlock code={SURFACE_CODE} />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Closed</h2>
              <div className={demo.exampleCanvas}>
                <div className={demo.fill}>
                  <Shell side="left">
                    <DemoBar defaultOpen={false} />
                  </Shell>
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Starts as a compact rail. The brand mark opens it. Icons stay; labels are
                  clipped and each row names itself in a tooltip, with its count. A parent icon
                  opens a flyout of its children; Escape or Left closes it. The slot stays in the
                  layout.
                </p>
              </div>
              <CodeBlock code={CLOSED_CODE} />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Right side</h2>
              <div className={demo.exampleCanvas}>
                <div className={demo.fill}>
                  <Shell side="right">
                    <DemoBar side="right" />
                  </Shell>
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  side=&quot;right&quot;. The consumer shell uses row-reverse. SideNav is a column and
                  does not wrap the page.
                </p>
              </div>
              <CodeBlock code={RIGHT_CODE} />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Flush</h2>
              <div className={demo.exampleCanvas}>
                <div className={demo.fill}>
                  <Shell side="left">
                    <DemoBar showHeader={false} radius="none" />
                  </Shell>
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  radius=&quot;none&quot; for a square column in an app shell. Pair with showHeader false
                  when AppHeader already shows brand.
                </p>
              </div>
              <CodeBlock code={FLUSH_CODE} />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Slots</h2>
              <div className={demo.exampleCanvas}>
                <div className={demo.fill}>
                  <Shell side="left">
                    <SlotsBar />
                  </Shell>
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  header replaces the brand; a custom header keeps a Toggle, which closes the rail
                  and, on the closed rail, moves to the start edge to reopen it. For a mark inside
                  your header, build it from compose parts with SideNav.Brand. beforeGroups and afterGroups
                  pin above and below the scrolling groups. footer takes items or any node.
                  renderItem wraps one row: keep the node it gives you, it carries aria-current and
                  the disclosure state.
                </p>
              </div>
              <CodeBlock code={SLOTS_CODE} />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Account and icon mark</h2>
              <div className={demo.exampleCanvas}>
                <div className={demo.fill}>
                  <Shell side="left">
                    <AccountBar />
                  </Shell>
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  account puts the signed-in user last in the footer: kit Avatar, name, a secondary
                  line such as the email, and an optional action (a tertiary icon Button, default
                  icon LogOut, named by its label). Long text truncates; the full text stays in the
                  page for screen readers and shows as the hover title. On the closed rail only the
                  avatar shows, on the icon axis, with the name as its tooltip; the action comes back
                  when the rail opens. markIcon puts a Lucide icon on the brand fill instead of the
                  letter. With compose parts: SideNav.Account in SideNav.Footer, and SideNav.Brand markIcon.
                </p>
              </div>
              <CodeBlock code={ACCOUNT_CODE} />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>In a Drawer</h2>
              <div className={styles.exampleCanvas}>
                <DrawerDemo />
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Inside a kit Drawer, SideNav fills the Drawer: no rail width, edge border, or card
                  frame, and it is always open (the Toggle hides). Rows line up with the Drawer
                  title. The app-shell pattern does this below the breakpoint.
                </p>
              </div>
              <CodeBlock code={DRAWER_CODE} />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Build your own nav</h2>
              <div className={demo.exampleCanvas}>
                <div className={demo.fill}>
                  <Shell side="left">
                    <ComposedBar />
                  </Shell>
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Assemble the compose parts when the data props are not enough. SideNav.Root holds the
                  open state. SideNav.Brand is the mark and title; with SideNav.Toggle beside it the
                  Toggle closes the rail and the mark stays on the closed rail to reopen it (without
                  a Brand, the Toggle itself moves to the start edge and reopens, so a header with
                  only a switcher works too). Closing moves focus to the mark (Open); reopening by mark or Toggle moves focus to Close. Slot holds the workspace switcher. Section takes a label and Item rows;
                  Item children make a disclosure. Slot pins content outside the scroll
                  (keepOnRail keeps pinned rows usable). On the closed rail every Item shows its
                  label in a kit Tooltip. In Server Components use the named exports
                  (SideNavRoot, SideNavBrand, SideNavItem, …). The preset SideNav is built from these parts.
                </p>
              </div>
              <CodeBlock code={COMPOSE_CODE} />
            </section>
          </div>
          </DocSearch>
        )}
      </section>
    </div>
  );
}
