"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import type { KitIcon } from "../Button/lucideName";
import { Command } from "../Command";
import type { CommandGroup } from "../Command";
import { DropdownMenu } from "../DropdownMenu";
import type { DropdownMenuGroup } from "../DropdownMenu";
import { Input } from "../Input";
import { Modal } from "../Modal";
import {
  SideNavBrand,
  SideNavFooter,
  SideNavHeader,
  SideNavItem,
  SideNavNav,
  SideNavRoot,
  SideNavSection,
  SideNavSlot,
  SideNavToggle,
  useSideNav,
} from "../SideNav";
import { cx } from "./cx";
import styles from "./appNav.module.css";

/**
 * The shared app nav the screens render: a kit SideNav with variant single that starts closed as an
 * icon rail (each row named in a kit Tooltip). The header holds the logo mark and the collapse Toggle;
 * a parent row (Billing) is a disclosure, a flyout on the closed rail; the account menu sits at the
 * foot. Open or closed is remembered for the browser session, under the same key as AppShellPattern's
 * rail. In the narrow Drawer it is one expanded column with the workspace switcher. Internal: each screen passes its own rows, its active row and its workspace
 * and user props; the sample values below are only defaults.
 */

/** The Northwind sample logo. Fills with the brand icon colour, or with currentColor on the brand mark (`onBrand`). */
export function NorthwindLogo({
  className,
  onBrand = false,
}: {
  className?: string;
  size?: number | string;
  onBrand?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 63 59"
      aria-hidden="true"
      focusable="false"
      fill="currentColor"
      className={cx(styles.logo, onBrand && styles.logoOnBrand, className)}
    >
      <path d="M27.7696 33.9423L19.6599 20.6719L9.82994 38.4886L0 56.3054H15.7279L27.7696 33.9423Z" />
      <path d="M29.4812 1.44167L22.3329 16.7865L46.3377 56.2469L62.666 56.2469L29.4812 1.44167Z" />
    </svg>
  );
}

/** Sample workspaces in the switcher menu. The current workspace's name is marked selected. */
function workspaceMenu(name: string): DropdownMenuGroup[] {
  const others = ["Northwind", "Northwind EU"].filter(
    (other) => other !== name,
  );
  return [
    {
      heading: "Workspaces",
      items: [
        { id: "current", label: name, selected: true },
        ...others.map((other) => ({ id: other, label: other })),
      ],
    },
    {
      items: [{ id: "new-workspace", label: "Create workspace", icon: "Plus" }],
    },
  ];
}

/** One nav row. Rows with `items` are an expandable group (one level). Digits in `badge` render as a kit Count. */
export interface AppNavRow {
  id: string;
  label: string;
  icon?: KitIcon;
  badge?: string;
  items?: AppNavRow[];
}

export interface AppNavGroup {
  /** Section label. Omit for the first, unlabeled section. */
  label?: string;
  rows: AppNavRow[];
}

export interface AppNavProps {
  /** Accessible name of the nav landmark. */
  label: string;
  workspace: { name: string; icon?: KitIcon };
  groups: AppNavGroup[];
  /** The current row's id. */
  active: string;
  /** A row, a footer row or a Quick actions result was picked. */
  onNavigate: (id: string) => void;
  /** Rows above the account row, e.g. Back to app. */
  footer?: AppNavRow[];
  user: { name: string; email?: string; src?: string };
  /** In the narrow Drawer: the Drawer's title and Close stand in for the top row, so the switcher moves under it. */
  inDrawer?: boolean;
}

const QUICK_ACTIONS = "Quick actions";
/** A second sample account for Switch account (the screens take no accounts prop). */
const OTHER_ACCOUNT = { name: "Jordan Lee", email: "jordan@northwind.example" };

/**
 * The profile menu: profile, settings and docs, then Switch account (the signed-in account
 * selected, a sample second account) and Add account. Text-only rows: menu items take no avatar.
 */
function accountGroups(user: AppNavProps["user"]): DropdownMenuGroup[] {
  return [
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
        { id: "account-current", label: user.name, description: user.email, selected: true },
        { id: "account-other", label: OTHER_ACCOUNT.name, description: OTHER_ACCOUNT.email },
      ],
    },
    { items: [{ id: "add-account", label: "Add account", icon: "Plus" }] },
  ];
}

/** Every leaf row, for the Quick actions command menu. */
function leaves(rows: AppNavRow[]): AppNavRow[] {
  return rows.flatMap((row) => (row.items?.length ? leaves(row.items) : [row]));
}

function Switcher({ workspace }: { workspace: AppNavProps["workspace"] }) {
  return (
    <span className={styles.workspace}>
      <DropdownMenu
        appearance="ghost"
        mode="neutral"
        size="sm"
        trigger={workspace.name}
        iconStart={workspace.icon ?? NorthwindLogo}
        iconEnd="ChevronsUpDown"
        groups={workspaceMenu(workspace.name)}
      />
    </span>
  );
}

/**
 * The signed-in user's menu at the foot of the nav. On the rail: the round avatar trigger, named by
 * the user's name; in the Drawer: the full account card. Both show the photo (user.src) and an
 * online presence mark. Header shows the name and email; Account settings goes to the screen's
 * Settings row when it has one; the other rows and Sign out (the footer action) are samples: the
 * screens take no callbacks for them, so they only close the menu.
 */
function AccountMenu({
  user,
  destinations,
  onNavigate,
}: {
  user: AppNavProps["user"];
  /** Every leaf row id, so a menu item only navigates where the screen has that row. */
  destinations: string[];
  onNavigate: (id: string) => void;
}) {
  const { rail } = useSideNav();
  // The signed-in person is using the app, so their presence mark reads online.
  const account = { name: user.name, secondary: user.email, src: user.src, presence: "online" as const };
  return (
    <span className={styles.account}>
      <DropdownMenu
        triggerStyle={rail ? "avatar" : "account"}
        triggerAccount={account}
        align="start"
        header={{ name: user.name, secondary: user.email }}
        groups={accountGroups(user)}
        footer={{ action: { id: "sign-out", label: "Sign out", icon: "LogOut" } }}
        onSelect={(id) => {
          if (destinations.includes(id)) onNavigate(id);
        }}
      />
    </span>
  );
}

/*
 * Rail collapse is remembered for the browser session (sessionStorage), under AppShellPattern's key so
 * screens and patterns agree. The server render and first paint use the default (closed), so
 * hydration matches; the stored value applies after.
 */
const COLLAPSED_KEY = "agentic-ds-kit:app-shell:collapsed";
const collapsedListeners = new Set<() => void>();

function readCollapsed(): string | null {
  try {
    return window.sessionStorage.getItem(COLLAPSED_KEY);
  } catch {
    return null;
  }
}

function subscribeCollapsed(onChange: () => void) {
  collapsedListeners.add(onChange);
  return () => {
    collapsedListeners.delete(onChange);
  };
}

function useStoredCollapsed(fallback: boolean): [boolean, (next: boolean) => void] {
  const stored = useSyncExternalStore(subscribeCollapsed, readCollapsed, () => null);
  // Storage can be blocked; keep an in-memory copy so the Toggle still works.
  const [memory, setMemory] = useState<boolean | null>(null);
  const value = stored != null ? stored === "1" : (memory ?? fallback);
  return [
    value,
    (next) => {
      setMemory(next);
      try {
        window.sessionStorage.setItem(COLLAPSED_KEY, next ? "1" : "0");
      } catch {
        // Storage blocked (private mode, sandbox): the state still changes for this page.
      }
      collapsedListeners.forEach((listener) => listener());
    },
  ];
}

const EXPAND_LABEL = "Expand sidebar";
const COLLAPSE_LABEL = "Collapse sidebar";

/** Logo mark and the collapse Toggle. On the closed rail the mark reopens the nav; both carry aria-expanded. */
function RailHeader({ workspace, railId }: { workspace: AppNavProps["workspace"]; railId: string }) {
  const { open } = useSideNav();
  return (
    <SideNavHeader>
      <SideNavBrand
        title={workspace.name}
        markIcon={workspace.icon ?? <NorthwindLogo onBrand />}
        openLabel={EXPAND_LABEL}
        aria-expanded={open ? undefined : false}
        aria-controls={open ? undefined : railId}
      />
      <SideNavToggle
        closeLabel={COLLAPSE_LABEL}
        openLabel={EXPAND_LABEL}
        aria-expanded={open}
        aria-controls={railId}
      />
    </SideNavHeader>
  );
}

/** Quick actions: a read-only field with the ⌘K hint; one icon row on the closed rail. */
function QuickActions({ onOpen }: { onOpen: () => void }) {
  const { rail } = useSideNav();
  const id = useId();
  if (rail) {
    return (
      <SideNavSection>
        <SideNavItem
          label={QUICK_ACTIONS}
          icon="Search"
          aria-haspopup="dialog"
          aria-keyshortcuts="Meta+K Control+K"
          onClick={onOpen}
        />
      </SideNavSection>
    );
  }
  return (
    <Input
      id={id}
      className={styles.search}
      type="search"
      size="md"
      iconStart="Search"
      placeholder={QUICK_ACTIONS}
      ariaLabel={QUICK_ACTIONS}
      end="⌘K"
      readOnly
      aria-haspopup="dialog"
      aria-keyshortcuts="Meta+K Control+K"
      onClick={onOpen}
      onKeyDown={(event) => {
        const typed =
          event.key.length === 1 &&
          !event.metaKey &&
          !event.ctrlKey &&
          !event.altKey;
        if (event.key === "Enter" || typed) {
          event.preventDefault();
          onOpen();
        }
      }}
    />
  );
}

export function AppNav({
  label,
  workspace,
  groups,
  active,
  onNavigate,
  footer,
  user,
  inDrawer = false,
}: AppNavProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [collapsed, setCollapsed] = useStoredCollapsed(true);
  const railId = useId();
  const commandRef = useRef<HTMLDivElement>(null);

  // ⌘K / Ctrl+K anywhere on the page opens Quick actions.
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (
        (event.metaKey || event.ctrlKey) &&
        !event.altKey &&
        !event.shiftKey &&
        event.key.toLowerCase() === "k"
      ) {
        event.preventDefault();
        setSearchOpen((open) => !open);
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  // The Modal focuses its first control (Close); put focus in the command input instead.
  useEffect(() => {
    if (!searchOpen) return undefined;
    const frame = requestAnimationFrame(() =>
      commandRef.current?.querySelector<HTMLInputElement>("input")?.focus(),
    );
    return () => cancelAnimationFrame(frame);
  }, [searchOpen]);

  const row = (item: AppNavRow) => (
    <SideNavItem
      key={item.id}
      label={item.label}
      icon={item.icon}
      badge={item.badge}
      active={!item.items?.length && item.id === active}
      defaultExpanded={item.items?.length ? true : undefined}
      onClick={item.items?.length ? undefined : () => onNavigate(item.id)}
    >
      {item.items?.map(row)}
    </SideNavItem>
  );

  const leafRows = leaves([
    ...groups.flatMap((group) => group.rows),
    ...(footer ?? []),
  ]);
  const commandGroups: CommandGroup[] = [
    {
      heading: "Go to",
      items: leafRows.map((item) => ({
        id: item.id,
        label: item.label,
        icon: item.icon,
      })),
    },
  ];

  return (
    <>
      <SideNavRoot
        id={inDrawer ? undefined : railId}
        aria-label={label}
        radius={inDrawer ? "md" : "none"}
        variant="single"
        open={inDrawer ? undefined : !collapsed}
        onOpenChange={inDrawer ? undefined : (next) => setCollapsed(!next)}
      >
        {inDrawer ? null : <RailHeader workspace={workspace} railId={railId} />}
        {inDrawer ? (
          <SideNavSlot className={styles.slot}>
            <Switcher workspace={workspace} />
          </SideNavSlot>
        ) : null}
        <SideNavSlot keepOnRail className={styles.slot}>
          <QuickActions onOpen={() => setSearchOpen(true)} />
        </SideNavSlot>
        <SideNavNav>
          {groups.map((group, index) => (
            <SideNavSection
              key={group.label ?? `group-${index}`}
              label={group.label}
            >
              {group.rows.map(row)}
            </SideNavSection>
          ))}
        </SideNavNav>
        <SideNavFooter>
          {footer?.length ? (
            <SideNavSection>{footer.map(row)}</SideNavSection>
          ) : null}
          <AccountMenu
            user={user}
            destinations={leafRows.map((item) => item.id)}
            onNavigate={onNavigate}
          />
        </SideNavFooter>
      </SideNavRoot>
      <Modal
        open={searchOpen}
        title="Search"
        onClose={() => setSearchOpen(false)}
      >
        <Command
          ref={commandRef}
          label="Search"
          placeholder="Search pages"
          groups={commandGroups}
          onSelect={(id) => {
            setSearchOpen(false);
            onNavigate(id);
          }}
        />
      </Modal>
    </>
  );
}

/** The groups with `badge` set on one row (nested rows too). Undefined clears it. */
export function withBadge(
  groups: AppNavGroup[],
  id: string,
  badge: string | undefined,
): AppNavGroup[] {
  const mark = (rows: AppNavRow[]): AppNavRow[] =>
    rows.map((row) =>
      row.id === id
        ? { ...row, badge }
        : row.items
          ? { ...row, items: mark(row.items) }
          : row,
    );
  return groups.map((group) => ({ ...group, rows: mark(group.rows) }));
}
