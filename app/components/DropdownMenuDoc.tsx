"use client";

import { useState } from "react";
import { DropdownMenu } from "agentic-ds-kit";
import type { DropdownMenuGroup } from "agentic-ds-kit";
import { CodeBlock } from "./CodeBlock";
import styles from "./ComponentDoc.module.css";
import { DocTabList } from "./DocTabList";
import { DocNotes } from "./DocNotes";

const ACCOUNT_GROUPS: DropdownMenuGroup[] = [
  {
    heading: "My account",
    items: [
      { id: "profile", label: "Profile", shortcut: "⇧⌘P" },
      { id: "billing", label: "Billing", shortcut: "⌘B" },
      { id: "settings", label: "Settings", shortcut: "⌘S" },
    ],
  },
  {
    items: [
      { id: "team", label: "Team" },
      {
        id: "invite",
        label: "Invite users",
        submenu: [
          {
            items: [
              { id: "email", label: "Email" },
              { id: "message", label: "Message" },
            ],
          },
          {
            items: [{ id: "more", label: "More…" }],
          },
        ],
      },
      { id: "new-team", label: "New team", shortcut: "⌘T" },
    ],
  },
  {
    items: [
      { id: "github", label: "GitHub" },
      { id: "support", label: "Support" },
      { id: "api", label: "API", disabled: true },
    ],
  },
  {
    items: [{ id: "logout", label: "Log out", shortcut: "⇧⌘Q" }],
  },
];

const ICON_GROUPS: DropdownMenuGroup[] = [
  {
    heading: "My account",
    items: [
      { id: "profile", label: "Profile", icon: "User", shortcut: "⇧⌘P" },
      { id: "billing", label: "Billing", icon: "CreditCard", shortcut: "⌘B" },
      { id: "settings", label: "Settings", icon: "Settings", shortcut: "⌘S" },
    ],
  },
  {
    items: [
      { id: "new-team", label: "New team", icon: "User", shortcut: "⌘T" },
    ],
  },
];

// The destructive item sits in its own last group, with an icon and a verb label.
const DESTRUCTIVE_GROUPS: DropdownMenuGroup[] = [
  {
    items: [
      { id: "edit", label: "Edit", icon: "Pencil" },
      { id: "share", label: "Share", icon: "Share2" },
    ],
  },
  { items: [{ id: "delete", label: "Delete", icon: "Trash2", danger: true }] },
];

const ROW_GROUPS: DropdownMenuGroup[] = [
  {
    items: [
      { id: "open", label: "Open", icon: "ExternalLink", shortcut: "⌘O" },
      { id: "rename", label: "Rename", icon: "Pencil", shortcut: "F2" },
      { id: "duplicate", label: "Duplicate", icon: "Copy", shortcut: "⌘D" },
      {
        id: "move",
        label: "Move to",
        icon: "Folder",
        submenu: [
          {
            items: [
              { id: "move-design", label: "Design" },
              { id: "move-research", label: "Research" },
              { id: "move-archive", label: "Archive" },
            ],
          },
        ],
      },
    ],
  },
  { items: [{ id: "delete-project", label: "Delete project", icon: "Trash2", danger: true, shortcut: "⌘⌫" }] },
];

const MASTER_CODE = `<DropdownMenu
  trigger="Open"
  size="md"
  groups={[
    {
      heading: "My account",
      items: [
        { id: "profile", label: "Profile", shortcut: "⇧⌘P" },
        { id: "billing", label: "Billing", shortcut: "⌘B" },
        { id: "settings", label: "Settings", shortcut: "⌘S" },
      ],
    },
    {
      items: [
        { id: "team", label: "Team" },
        {
          id: "invite",
          label: "Invite users",
          submenu: [{ items: [{ id: "email", label: "Email" }, { id: "message", label: "Message" }] }],
        },
        { id: "new-team", label: "New team", shortcut: "⌘T" },
      ],
    },
  ]}
  onSelect={(id) => {}}
/>`;

const ICONS_CODE = `<DropdownMenu
  trigger="Open"
  groups={[
    {
      heading: "My account",
      items: [
        { id: "profile", label: "Profile", icon: "User", shortcut: "⇧⌘P" },
        { id: "billing", label: "Billing", icon: "CreditCard", shortcut: "⌘B" },
      ],
    },
  ]}
/>`;

const DESTRUCTIVE_CODE = `<DropdownMenu
  trigger="Actions"
  groups={[
    { items: [{ id: "edit", label: "Edit", icon: "Pencil" }] },
    { items: [{ id: "delete", label: "Delete", icon: "Trash2", danger: true }] },
  ]}
/>`;

const SMALL_CODE = `<DropdownMenu
  trigger="Actions"
  size="sm"
  groups={[
    {
      items: [
        { id: "edit", label: "Edit", icon: "Pencil" },
        { id: "share", label: "Share", icon: "Share2" },
      ],
    },
    { items: [{ id: "delete", label: "Delete", icon: "Trash2", danger: true }] },
  ]}
/>`;

const ACCOUNT_CARD_CODE = `<DropdownMenu
  triggerStyle="account"
  triggerAccount={{ name: "Olivia Rhye", secondary: "olivia@acme.example", presence: "online" }}
  size="lg"
  header={{
    name: "Olivia Rhye",
    secondary: "olivia@acme.example",
    avatar: { presence: "online" },
    badge: "Pro",
  }}
  groups={[
    {
      items: [
        { id: "profile", label: "View profile", icon: "User", shortcut: "⌘K P" },
        { id: "settings", label: "Settings", icon: "Settings", shortcut: "⌘," },
        { id: "shortcuts", label: "Keyboard shortcuts", icon: "CircleHelp", shortcut: "?" },
      ],
    },
    {
      items: [
        { id: "dark", label: "Dark mode", icon: "Moon", switch: true, selected: dark },
        { id: "support", label: "Support", icon: "MessageCircle" },
      ],
    },
  ]}
  footer={{ action: { id: "sign-out", label: "Sign out", icon: "LogOut" }, meta: "Agentix v4.2.0" }}
  onSelect={(id) => {
    if (id === "dark") setDark(!dark);
  }}
/>`;

const VIEW_CODE = `<DropdownMenu
  trigger="View"
  iconStart="SlidersHorizontal"
  groups={[
    {
      heading: "Columns",
      items: [
        { id: "col-owner", label: "Owner", checkbox: true, selected: columns.owner },
        { id: "col-status", label: "Status", checkbox: true, selected: columns.status },
        { id: "col-updated", label: "Last updated", checkbox: true, selected: columns.updated },
      ],
    },
    {
      heading: "Density",
      selection: "radio",
      items: [
        { id: "density-comfortable", label: "Comfortable", selected: density === "comfortable" },
        { id: "density-compact", label: "Compact", selected: density === "compact" },
      ],
    },
    {
      items: [
        { id: "group", label: "Group by status", switch: true, selected: grouped },
        { id: "archived", label: "Show archived", switch: true, selected: archived },
      ],
    },
  ]}
  onSelect={toggle}
/>`;

const AVATAR_CODE = `<DropdownMenu
  triggerStyle="avatar"
  triggerAccount={{ name: "Olivia Rhye", presence: "away" }}
  header={{ name: "Acme Inc.", secondary: "Team plan · 8 of 10 seats" }}
  groups={[
    {
      items: [
        { id: "workspace", label: "Workspace settings", icon: "LayoutGrid" },
        { id: "members", label: "Members", icon: "Users" },
        { id: "billing", label: "Billing", icon: "CreditCard" },
      ],
    },
  ]}
/>`;

// Account menu from the board: start icons stay, the radio check sits in the end slot, Theme opens a submenu.
const WORKSPACE_GROUPS: DropdownMenuGroup[] = [
  {
    heading: "Boris Jovanovic",
    items: [
      { id: "profile", label: "Profile", icon: "User", shortcut: "⇧⌘P" },
      { id: "settings", label: "Settings", icon: "Settings", shortcut: "⌘," },
      {
        id: "theme",
        label: "Theme",
        icon: "Eye",
        submenu: [
          {
            selection: "radio",
            items: [
              { id: "theme-light", label: "Light", icon: "Sun", selected: true },
              { id: "theme-dark", label: "Dark", icon: "Moon", selected: false },
            ],
          },
        ],
      },
    ],
  },
  {
    heading: "Workspaces",
    selection: "radio",
    items: [
      { id: "agentix", label: "Agentix", icon: "LayoutGrid", selected: true },
      { id: "northwind", label: "Northwind Labs", icon: "LayoutGrid", selected: false },
    ],
  },
  { items: [{ id: "create-workspace", label: "Create workspace", icon: "Plus" }] },
  { items: [{ id: "sign-out", label: "Sign out", icon: "LogOut" }] },
];

const WORKSPACE_CODE = `<DropdownMenu
  iconStart="ChevronsUpDown"
  ariaLabel="Account menu"
  appearance="ghost" mode="neutral"
  align="end"
  groups={[
    {
      heading: "Boris Jovanovic",
      items: [
        { id: "profile", label: "Profile", icon: "User", shortcut: "⇧⌘P" },
        { id: "settings", label: "Settings", icon: "Settings", shortcut: "⌘," },
        {
          id: "theme",
          label: "Theme",
          icon: "Eye",
          submenu: [{ selection: "radio", items: [
            { id: "theme-light", label: "Light", icon: "Sun", selected: theme === "light" },
            { id: "theme-dark", label: "Dark", icon: "Moon", selected: theme === "dark" },
          ] }],
        },
      ],
    },
    {
      heading: "Workspaces",
      selection: "radio",
      items: [
        { id: "agentix", label: "Agentix", icon: "LayoutGrid", selected: workspace === "agentix" },
        { id: "northwind", label: "Northwind Labs", icon: "LayoutGrid", selected: workspace === "northwind" },
      ],
    },
    { items: [{ id: "create-workspace", label: "Create workspace", icon: "Plus" }] },
    { items: [{ id: "sign-out", label: "Sign out", icon: "LogOut" }] },
  ]}
  onSelect={(id) => {}}
/>`;

const SWITCH_ACCOUNT_GROUPS: DropdownMenuGroup[] = [
  {
    heading: "Switch account",
    selection: "radio",
    items: [
      { id: "maya", label: "Maya Chen", description: "maya@northwind.com", avatar: { presence: "online" }, selected: true },
      { id: "sam", label: "Sam Patel", description: "sam@contoso.com", avatar: { presence: "away" }, selected: false },
      { id: "northwind", label: "Northwind Labs", description: "Workspace", avatar: { shape: "square" }, selected: false },
    ],
  },
  { items: [{ id: "add-account", label: "Add account", icon: "Plus" }] },
];

const SWITCH_ACCOUNT_CODE = `<DropdownMenu
  triggerStyle="avatar"
  triggerAccount={{ name: "Maya Chen", presence: "online" }}
  groups={[
    {
      heading: "Switch account",
      selection: "radio",
      items: [
        { id: "maya", label: "Maya Chen", description: "maya@northwind.com", avatar: { presence: "online" }, selected: true },
        { id: "sam", label: "Sam Patel", description: "sam@contoso.com", avatar: { presence: "away" }, selected: false },
        { id: "northwind", label: "Northwind Labs", description: "Workspace", avatar: { shape: "square" }, selected: false },
      ],
    },
    { items: [{ id: "add-account", label: "Add account", icon: "Plus" }] },
  ]}
/>`;

const ICON_ONLY_CODE = `<DropdownMenu
  iconStart="Ellipsis"
  ariaLabel="Project actions"
  appearance="ghost" mode="neutral"
  align="end"
  groups={[
    {
      items: [
        { id: "open", label: "Open", icon: "ExternalLink", shortcut: "⌘O" },
        { id: "rename", label: "Rename", icon: "Pencil", shortcut: "F2" },
        { id: "move", label: "Move to", icon: "Folder", submenu: [{ items: [{ id: "move-design", label: "Design" }] }] },
      ],
    },
    { items: [{ id: "delete-project", label: "Delete project", icon: "Trash2", danger: true, shortcut: "⌘⌫" }] },
  ]}
/>`;

type Density = "comfortable" | "compact";

export function DropdownMenuDoc() {
  const [tab, setTab] = useState<"preview" | "variants">("preview");
  const [open, setOpen] = useState(true);
  const [dark, setDark] = useState(false);
  const [visible, setVisible] = useState({ owner: true, status: true, updated: false });
  const [density, setDensity] = useState<Density>("comfortable");
  const [grouped, setGrouped] = useState(false);
  const [archived, setArchived] = useState(false);

  const accountCardGroups: DropdownMenuGroup[] = [
    {
      items: [
        { id: "profile", label: "View profile", icon: "User", shortcut: "⌘K P" },
        { id: "settings", label: "Settings", icon: "Settings", shortcut: "⌘," },
        { id: "shortcuts", label: "Keyboard shortcuts", icon: "CircleHelp", shortcut: "?" },
      ],
    },
    {
      items: [
        { id: "dark", label: "Dark mode", icon: "Moon", switch: true, selected: dark },
        { id: "support", label: "Support", icon: "MessageCircle" },
      ],
    },
  ];

  const viewGroups: DropdownMenuGroup[] = [
    {
      heading: "Columns",
      items: [
        { id: "col-owner", label: "Owner", checkbox: true, selected: visible.owner },
        { id: "col-status", label: "Status", checkbox: true, selected: visible.status },
        { id: "col-updated", label: "Last updated", checkbox: true, selected: visible.updated },
      ],
    },
    {
      heading: "Density",
      selection: "radio",
      items: [
        { id: "density-comfortable", label: "Comfortable", selected: density === "comfortable" },
        { id: "density-compact", label: "Compact", selected: density === "compact" },
      ],
    },
    {
      items: [
        { id: "group", label: "Group by status", switch: true, selected: grouped },
        { id: "archived", label: "Show archived", switch: true, selected: archived },
      ],
    },
  ];

  function onViewSelect(id: string) {
    if (id === "col-owner") setVisible((v) => ({ ...v, owner: !v.owner }));
    if (id === "col-status") setVisible((v) => ({ ...v, status: !v.status }));
    if (id === "col-updated") setVisible((v) => ({ ...v, updated: !v.updated }));
    if (id === "density-comfortable") setDensity("comfortable");
    if (id === "density-compact") setDensity("compact");
    if (id === "group") setGrouped((on) => !on);
    if (id === "archived") setArchived((on) => !on);
  }

  return (
    <div>
      <header className={styles.hero}>
        <h2 className={styles.heroTitle}>DropdownMenu</h2>
        <p className={styles.lede}>
          Actions from a kit Button. Select is a form list. Command is searchable in a Modal.
        </p>
      </header>

      <section className={styles.master} aria-labelledby="dropdownmenu-master">
        <div className={styles.masterHeader}>
          <h2 id="dropdownmenu-master" className={styles.masterTitle}>
            Master
          </h2>
          <p className={styles.masterSummary}>
            One component. Groups and items are data. No Trigger, Content, or Item cousins.
          </p>
          <DocTabList value={tab} onChange={(id) => setTab(id as "preview" | "variants")} />
        </div>

        {tab === "preview" ? (
          <div role="tabpanel" aria-label="Preview">
            <div className={styles.layout}>
              <div className={`${styles.canvas} ${styles.canvasMenu}`}>
                <div className={styles.previewRow}>
                  <DropdownMenu
                    trigger="Open"
                    size="md"
                    groups={ACCOUNT_GROUPS}
                    open={open}
                    onOpenChange={setOpen}
                  />
                </div>
              </div>
            </div>
            <DocNotes>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Act on one thing, up to about ten actions, from a button, ⋯ or nav item. Rows follow
                  size: sm 28px for dense tables, md 32px by default, lg 40px. It opens 4px below,
                  flips above when there is more room there, and caps its height at the screen minus
                  16px. Type a letter to jump to an item. If people type to find it, use Command; if
                  they pick a value to save, use Select. Do not add Trigger or Item cousins.
                </p>
              </div>
              <CodeBlock code={MASTER_CODE} />
            </DocNotes>
          </div>
        ) : (
          <div className={styles.variants} role="tabpanel" aria-label="Variants">
            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Gliding highlight</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewFill}>
                  <DropdownMenu trigger="Open" groups={ICON_GROUPS} />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Open the menu, then hover the rows or move with the arrow keys: one fill glides from row to row instead of jumping. Keyboard focus moves it the same way and the focus ring stays on the row. With reduced motion turned on, the fill jumps with no slide. Submenus glide the same way.
                </p>
              </div>
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Icons and shortcuts</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewFill}>
                  <DropdownMenu trigger="Open" groups={ICON_GROUPS} />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Item icon is a Lucide name. Shortcut is a hint, not a keybinding: one Geist Mono chip
                  per key, and the item sets aria-keyshortcuts so it is read once.
                </p>
              </div>
              <CodeBlock code={ICONS_CODE} />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Destructive</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewFill}>
                  <DropdownMenu trigger="Actions" groups={DESTRUCTIVE_GROUPS} />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  danger marks an irreversible item. Give it an icon and a verb label so the tone is not
                  colour alone, and put it in its own last group. Not a second menu.
                </p>
              </div>
              <CodeBlock code={DESTRUCTIVE_CODE} />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Small</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewFill}>
                  <DropdownMenu trigger="Actions" size="sm" groups={DESTRUCTIVE_GROUPS} />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  size=&quot;sm&quot; gives a 28px trigger for dense tables and toolbars. Keep md for most menus
                  and lg for account cards.
                </p>
              </div>
              <CodeBlock code={SMALL_CODE} />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Account card with header and footer</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewFill}>
                  <DropdownMenu
                    triggerStyle="account"
                    triggerAccount={{ name: "Olivia Rhye", secondary: "olivia@acme.example", presence: "online" }}
                    size="lg"
                    header={{
                      name: "Olivia Rhye",
                      secondary: "olivia@acme.example",
                      avatar: { presence: "online" },
                      badge: "Pro",
                    }}
                    groups={accountCardGroups}
                    footer={{ action: { id: "sign-out", label: "Sign out", icon: "LogOut" }, meta: "Agentix v4.2.0" }}
                    onSelect={(id) => {
                      if (id === "dark") setDark((on) => !on);
                    }}
                  />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  triggerStyle=&quot;account&quot; is a full-width card that opens to the end. header
                  names who the menu is for and is read when it opens; it is not an item. A switch item
                  toggles in place and the menu stays open. footer.action is the last item in arrow
                  order; footer.meta is a quiet line under it.
                </p>
              </div>
              <CodeBlock code={ACCOUNT_CARD_CODE} />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>View options: checkbox, radio and switch</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewFill}>
                  <DropdownMenu trigger="View" iconStart="SlidersHorizontal" groups={viewGroups} onSelect={onViewSelect} />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Checkbox rows are menuitemcheckbox, a radio group is menuitemradio, and switch rows are
                  menuitemcheckbox with a Switch to look at. Checkbox and switch rows keep the menu open
                  so several can change; picking a radio row closes it.
                </p>
              </div>
              <CodeBlock code={VIEW_CODE} />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Avatar trigger with a plan line</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewFill}>
                  <DropdownMenu
                    triggerStyle="avatar"
                    triggerAccount={{ name: "Olivia Rhye", presence: "away" }}
                    header={{ name: "Acme Inc.", secondary: "Team plan · 8 of 10 seats" }}
                    groups={[
                      {
                        items: [
                          { id: "workspace", label: "Workspace settings", icon: "LayoutGrid" },
                          { id: "members", label: "Members", icon: "Users" },
                          { id: "billing", label: "Billing", icon: "CreditCard" },
                        ],
                      },
                    ]}
                  />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  triggerStyle=&quot;avatar&quot; is a round button named by the person and their
                  presence. Leave out header.avatar for a text-only header such as a plan line.
                </p>
              </div>
              <CodeBlock code={AVATAR_CODE} />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Account menu with a radio group</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewFill}>
                  <DropdownMenu
                    iconStart="ChevronsUpDown"
                    ariaLabel="Account menu"
                    appearance="ghost" mode="neutral"
                    align="end"
                    groups={WORKSPACE_GROUPS}
                  />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  selection=&quot;radio&quot; makes the group menuitemradio rows; selected marks the
                  one chosen with a check in the end slot, and the start icon stays. Theme opens a
                  submenu with its own radio group. Create workspace is an action, so it sits in its
                  own group rather than the radio group. Checkbox rows stay per item. Align end for
                  account and row menus.
                </p>
              </div>
              <CodeBlock code={WORKSPACE_CODE} />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Switch account with avatars</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewFill}>
                  <DropdownMenu
                    triggerStyle="avatar"
                    triggerAccount={{ name: "Maya Chen", presence: "online" }}
                    groups={SWITCH_ACCOUNT_GROUPS}
                  />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Item avatar puts a kit Avatar before the label: sm in sm and md menus, md in lg; an sm avatar row is 32px. It is
                  named by the label and hidden from screen readers; a presence word is read after the
                  label. The email is the description, after the label on the same line. Square for a
                  workspace. Keep avatar rows in their own group.
                </p>
              </div>
              <CodeBlock code={SWITCH_ACCOUNT_CODE} />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Row menu: icon-only, submenu, destructive</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewFill}>
                  <DropdownMenu
                    iconStart="Ellipsis"
                    ariaLabel="Project actions"
                    appearance="ghost" mode="neutral"
                    align="end"
                    groups={ROW_GROUPS}
                  />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Icon-only needs ariaLabel. Move to opens a submenu with ArrowRight; ArrowLeft or Escape
                  closes only the submenu. DataTable Cell type=actionMenu composes this.
                </p>
              </div>
              <CodeBlock code={ICON_ONLY_CODE} />
            </section>
          </div>
        )}
      </section>
    </div>
  );
}
