"use client";

import { useState } from "react";
import { Checkbox, Field, ListView, Select } from "agentic-ds-kit";
import type { ListViewItem } from "agentic-ds-kit";
import { CodeBlock } from "./CodeBlock";
import styles from "./ComponentDoc.module.css";
import { DocTabList } from "./DocTabList";
import { DocNotes } from "./DocNotes";
import { SalesforceLogo, SlackLogo, StripeLogo } from "./logos";

const PEOPLE: ListViewItem[] = [
  {
    id: "maya",
    primary: "Maya Chen",
    secondary: "maya@acme.com",
    name: "Maya Chen",
    badge: "Admin",
    badgeTone: "info",
    actions: [
      { id: "edit", label: "Edit", icon: "Pencil" },
      { id: "remove", label: "Remove", icon: "Trash2", danger: true },
    ],
  },
  {
    id: "jon",
    primary: "Jon Hale",
    secondary: "jon@acme.com",
    name: "Jon Hale",
  },
  {
    id: "priya",
    primary: "Priya Shah",
    secondary: "priya@acme.com",
    name: "Priya Shah",
  },
  {
    id: "owen",
    primary: "Owen Blake",
    secondary: "owen@acme.com",
    name: "Owen Blake",
    disabled: true,
    badge: "Deactivated",
  },
];

const FILES: ListViewItem[] = [
  { id: "brand", primary: "Brand guidelines", secondary: "Updated yesterday", icon: "File", badge: "PDF", badgeTone: "neutral" },
  { id: "tokens", primary: "Token sheet", secondary: "Edited 2 hours ago", icon: "File" },
  { id: "archive", primary: "Archive", secondary: "Read only", icon: "Folder", disabled: true },
];

const GROUPED: ListViewItem[] = [
  { id: "maya", primary: "Maya Chen", secondary: "Product design", name: "Maya Chen", group: "design" },
  { id: "leo", primary: "Leo Hart", secondary: "Brand", name: "Leo Hart", group: "design" },
  { id: "jon", primary: "Jon Hale", secondary: "Frontend", name: "Jon Hale", group: "eng" },
  { id: "priya", primary: "Priya Shah", secondary: "Platform", name: "Priya Shah", group: "eng" },
];

const LONG_EMAILS: ListViewItem[] = [
  { id: "olivia", primary: "Olivia Rhye", secondary: "olivia.rhye@accounts.untitledui.com", name: "Olivia Rhye" },
  { id: "phoenix", primary: "Phoenix Baker-Montgomery", secondary: "phoenix.baker-montgomery@untitledui.com", name: "Phoenix Baker" },
];

const OVERFLOW: ListViewItem[] = [
  {
    id: "maya",
    primary: "Maya Chen",
    secondary: "Workspace owner",
    name: "Maya Chen",
    actions: [
      { id: "edit", label: "Edit", icon: "Pencil" },
      { id: "copy", label: "Copy", icon: "Copy" },
      { id: "remove", label: "Remove", icon: "Trash2", danger: true },
    ],
  },
];

const NEEDS_ATTENTION: ListViewItem[] = [
  { id: "fernway", primary: "Fernway Tours", secondary: "$310 · Low funds", priority: "medium", primaryAction: { id: "retry", label: "Retry", actionLabel: "Retry Fernway Tours" }, actions: [{ id: "open", label: "Open in Stripe" }, { id: "snooze", label: "Snooze a week" }] },
  { id: "marlow", primary: "Marlow Dental", secondary: "$1,450 · Expires Nov 30", priority: "high", primaryAction: { id: "link", label: "Send link", actionLabel: "Send link Marlow Dental" }, actions: [{ id: "open", label: "Open in Stripe" }, { id: "snooze", label: "Snooze a week" }] },
  { id: "hollis", primary: "Hollis & Grey", secondary: "$720 · Bank verification", priority: "high", primaryAction: { id: "email", label: "Email", actionLabel: "Email Hollis & Grey" }, actions: [{ id: "open", label: "Open in Stripe" }, { id: "snooze", label: "Snooze a week" }] },
  { id: "quarry", primary: "Quarry Coffee", secondary: "$260 · Expires Dec 4", priority: "medium", primaryAction: { id: "link", label: "Send link", actionLabel: "Send link Quarry Coffee" }, actions: [{ id: "open", label: "Open in Stripe" }, { id: "snooze", label: "Snooze a week" }] },
  { id: "brightline", primary: "Brightline Studio", secondary: "$640 · Declined twice", priority: "high", primaryAction: { id: "retry", label: "Retry", actionLabel: "Retry Brightline Studio" }, actions: [{ id: "open", label: "Open in Stripe" }, { id: "snooze", label: "Snooze a week" }] },
];

const INVOICES: ListViewItem[] = [
  { id: "inv-1821", primary: "Pinecrest Clinics", secondary: "INV-1821 · due Nov 1", value: "$14,700.00", meta: "20 days late", group: "nov" },
  { id: "inv-1842", primary: "Northwind Traders", secondary: "INV-1842 · due Nov 4", value: "$2,418.00", meta: "17 days late", group: "nov" },
  { id: "inv-1871", primary: "Scale plan · 24 seats", secondary: "INV-1871 · due Dec 1", value: "$2,016.00", badge: "Scheduled", group: "dec" },
  { id: "inv-1879", primary: "Onboarding 2 of 3", secondary: "INV-1879 · due Dec 15", value: "$1,500.00", badge: "Scheduled", group: "dec" },
];

const CODE = `<ListView
  label="People"
  items={[
    { id: "maya", primary: "Maya Chen", secondary: "maya@acme.com", name: "Maya Chen", badge: "Admin", badgeTone: "info" },
    { id: "jon", primary: "Jon Hale", secondary: "jon@acme.com", name: "Jon Hale" },
  ]}
/>`;

const SYNC_OPTIONS = [
  { value: "15m", label: "Every 15 minutes" },
  { value: "1h", label: "Every hour" },
  { value: "1d", label: "Once a day" },
];

function SyncSettings({ app }: { app: string }) {
  const id = `sync-${app.toLowerCase()}`;
  return (
    <div className={styles.previewStack}>
      <Field label="Sync frequency" htmlFor={id}>
        <Select id={id} defaultValue="1h" options={SYNC_OPTIONS} />
      </Field>
      <Checkbox id={`${id}-paid`} label={`Mark invoices paid when ${app} records a payment`} defaultChecked />
    </div>
  );
}

const APPS: ListViewItem[] = [
  {
    id: "stripe",
    primary: "Stripe",
    secondary: "Payments · account ending 4F2K",
    logo: <StripeLogo />,
    badge: "Connected",
    badgeTone: "success",
    meta: "synced 09:42",
    detail: <SyncSettings app="Stripe" />,
  },
  {
    id: "slack",
    primary: "Slack",
    secondary: "Alerts · #billing-ops · access ran out 2 Dec",
    logo: <SlackLogo />,
    badge: "Reconnect needed",
    badgeTone: "warning",
    actions: [{ id: "reconnect", label: "Reconnect", actionLabel: "Reconnect Slack" }],
    detail: <SyncSettings app="Slack" />,
  },
  {
    id: "salesforce",
    primary: "Salesforce",
    secondary: "CRM · accounts and contracts",
    logo: <SalesforceLogo />,
    badge: "Connected",
    badgeTone: "success",
    meta: "synced 08:00",
    detail: <SyncSettings app="Salesforce" />,
  },
];

export function ListViewDoc() {
  const [tab, setTab] = useState<"preview" | "variants">("preview");

  return (
    <div>
      <header className={styles.hero}>
        <h2 className={styles.heroTitle}>ListView</h2>
        <p className={styles.lede}>
          A list of records, one row each. Not Table. Not TreeView. Not the list-detail pattern.
        </p>
      </header>

      <section className={styles.master} aria-labelledby="listview-master">
        <div className={styles.masterHeader}>
          <h2 id="listview-master" className={styles.masterTitle}>
            Master
          </h2>
          <p className={styles.masterSummary}>
            Primary and secondary lines, kit Avatar, optional Badge, and at most two trailing actions.
          </p>
          <DocTabList value={tab} onChange={(id) => setTab(id as "preview" | "variants")} />
        </div>

        {tab === "preview" ? (
          <div role="tabpanel" aria-label="Preview">
            <div className={styles.layout}>
              <div className={styles.canvas}>
                <div className={styles.frameMd}>
                  <ListView label="People" items={PEOPLE} />
                </div>
              </div>
            </div>
            <DocNotes>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Use for people, files, and other records. Use Table when values line up in columns. Use
                  TreeView for a nested hierarchy. Use the list-detail pattern when a pane sits beside the
                  list.
                </p>
              </div>
              <CodeBlock code={CODE} />
            </DocNotes>
          </div>
        ) : (
          <div className={styles.variants} role="tabpanel" aria-label="Variants">
            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Gliding highlight</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.frameMd}>
                  <ListView label="Glide demo" items={PEOPLE} interaction="drill" />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Hover the rows or move with the arrow keys: the hover wash glides from row to row instead of jumping. Keyboard focus moves it the same way and the focus ring stays on the row. With reduced motion turned on, the wash jumps with no slide.
                </p>
              </div>
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Icon</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.frameMd}>
                  <ListView label="Files" items={FILES} />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Leading media is Avatar when name, src, or initials is set. Otherwise a Lucide icon. One
                  leading slot.
                </p>
              </div>
            </section>
            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Single select</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.frameMd}>
                  <ListView
                    label="Pick a person"
                    items={PEOPLE}
                    selection="single"
                    defaultSelected={["jon"]}
                  />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>One row at a time. Space or click selects. Disabled rows stay visible.</p>
              </div>
            </section>
            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Value and group total</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.frameMd}>
                  <ListView
                    label="Invoices"
                    items={INVOICES}
                    selection="single"
                    defaultSelected={["inv-1842"]}
                    groups={[
                      { id: "nov", label: "November", total: "$17,118.00" },
                      { id: "dec", label: "December", total: "$3,516.00" },
                    ]}
                  />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  value puts an amount on the right of the name in tabular figures, with meta and the badge under
                  it. A group&apos;s total sits on the right of its header. Format both yourself. The selected
                  row gets a heavier name on top of the fill.
                </p>
              </div>
              <CodeBlock
                code={`<ListView
  label="Invoices"
  selection="single"
  groups={[{ id: "nov", label: "November", total: "$17,118.00" }]}
  items={[
    { id: "inv-1842", primary: "Northwind Traders", secondary: "INV-1842 · due Nov 4", value: "$2,418.00", meta: "17 days late", group: "nov" },
  ]}
/>`}
              />
            </section>
            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Multiple · check</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.frameMd}>
                  <ListView
                    label="Choose people"
                    items={PEOPLE}
                    selection="multiple"
                    defaultSelected={["maya", "priya"]}
                  />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>Multiple uses the kit Checkbox. Do not invent a row check.</p>
              </div>
            </section>
            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Drill</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.frameMd}>
                  <ListView label="Open a person" items={PEOPLE} interaction="drill" />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Drill puts a chevron on the row and makes the body a button. Put detail beside the list,
                  not under the row.
                </p>
              </div>
            </section>
            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Group headers</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.frameMd}>
                  <ListView
                    label="Directory"
                    items={GROUPED}
                    groups={[
                      { id: "design", label: "Design" },
                      { id: "eng", label: "Engineering" },
                    ]}
                    collapsibleGroups
                  />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>Optional headers. collapsibleGroups lets people close a section.</p>
              </div>
            </section>
            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Overflow actions</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.frameMd}>
                  <ListView label="People" items={OVERFLOW} />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>Two actions stay on the row. A third goes in kit DropdownMenu.</p>
              </div>
            </section>
            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Truncate</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.frameSm}>
                  <ListView label="Account" items={LONG_EMAILS} truncate="secondary" />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  In a narrow column, truncate=&quot;secondary&quot; keeps long emails on one line with an
                  ellipsis instead of wrapping mid-word; &quot;both&quot; clips the primary line too. The full
                  text stays in the row&apos;s accessible name and shows as the hover title.
                </p>
              </div>
              <CodeBlock
                code={`<ListView
  label="Account"
  truncate="secondary"
  items={[{ id: "olivia", primary: "Olivia Rhye", secondary: "olivia.rhye@accounts.untitledui.com", name: "Olivia Rhye" }]}
/>`}
              />
            </section>
            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Size sm</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.frameMd}>
                  <ListView label="Compact people" items={PEOPLE} size="sm" selection="single" />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>xs, sm and md only. This kit has no Density.</p>
              </div>
            </section>
            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Size xs · priority · one verb</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.frameMd}>
                  <ListView
                    label="Needs attention"
                    size="xs"
                    sort="priority"
                    truncate="both"
                    items={NEEDS_ATTENTION}
                  />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  xs rows are 40px tall, for dense cards like a dashboard Needs attention list. priority puts a
                  bar marker in the leading slot and starts the secondary line with High, Medium or Low, so the
                  marker is never the only signal. sort=&quot;priority&quot; orders high first and keeps your order
                  within each level. primaryAction is the row&apos;s one verb in a fixed-width slot so verbs line
                  up; the other actions go in the menu. actionLabel names the button for screen readers when the
                  verb alone is not enough: visible &quot;Send link&quot;, read as &quot;Send link Marlow Dental&quot;. Keep the card&apos;s primary button off the rows.
                </p>
              </div>
              <CodeBlock
                code={`<ListView
  label="Needs attention"
  size="xs"
  sort="priority"
  truncate="both"
  items={[
    {
      id: "marlow",
      primary: "Marlow Dental",
      secondary: "$1,450 · Expires Nov 30",
      priority: "high",
      primaryAction: { id: "link", label: "Send link", actionLabel: "Send link Marlow Dental" },
      actions: [{ id: "open", label: "Open in Stripe" }, { id: "snooze", label: "Snooze a week" }],
    },
  ]}
/>`}
              />
            </section>
            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Connected apps: logo and detail</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.frameMd}>
                  <ListView label="Connected apps" items={APPS} defaultExpanded={["stripe"]} />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  logo puts the app&apos;s own mark on a 36px tile in the leading slot. detail opens in place under the row from its chevron, the row, Enter or the arrow keys; the open row&apos;s head is tinted and the panel starts at the copy column. It is independent of selection, and ignored on drill rows. detailInset=&quot;row&quot; starts the panel at the row&apos;s own padding instead, for a wide panel on a phone.
                </p>
              </div>
              <CodeBlock
                code={`<ListView
  label="Connected apps"
  defaultExpanded={["stripe"]}
  items={[
    { id: "stripe", primary: "Stripe", secondary: "Payments", logo: <StripeLogo />, badge: "Connected", badgeTone: "success", detail: <SyncSettings app="Stripe" /> },
    { id: "slack", primary: "Slack", secondary: "Alerts", logo: <SlackLogo />, badge: "Reconnect needed", badgeTone: "warning", detail: <SyncSettings app="Slack" /> },
  ]}
/>`}
              />
            </section>
            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Empty</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.frameMd}>
                  <ListView
                    label="People"
                    items={[]}
                    empty={{
                      title: "No people yet",
                      description: "Invite someone to this workspace.",
                      icon: "User",
                    }}
                  />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>Empty items render kit Empty. Do not invent a local blank slate.</p>
              </div>
            </section>
            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Status dot and time</h2>
              <div className={styles.exampleCanvas}>
                <ListView
                  label="Recent changes"
                  size="sm"
                  items={[
                    { id: "c1", primary: "Seats went up on three teams", secondary: "Mostly from the spring promotion", dot: "success", meta: "2h ago" },
                    { id: "c2", primary: "Two cards are about to expire", secondary: "Both renew on the 1st", dot: "warning", meta: "Yesterday" },
                    { id: "c3", primary: "Refund issued to one team", secondary: "Billed twice in error", dot: "neutral", meta: "Mon" },
                  ]}
                />
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  dot puts a small status dot in the leading slot when there is no avatar or icon; the text still says what happened. meta is short muted text at the row end, like a relative time.
                </p>
              </div>
              <CodeBlock
                code={`<ListView
  label="Recent changes"
  size="sm"
  items={[
    { id: "c1", primary: "Seats went up on three teams", secondary: "Mostly from the spring promotion", dot: "success", meta: "2h ago" },
    { id: "c2", primary: "Two cards are about to expire", secondary: "Both renew on the 1st", dot: "warning", meta: "Yesterday" },
  ]}
/>`}
              />
            </section>
            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Unread</h2>
              <div className={styles.exampleCanvas}>
                <ListView
                  label="Inbox"
                  items={[
                    { id: "u1", primary: "Dana Whit mentioned you on INV-1048", secondary: "Can we hold the late fee until Priya replies?", icon: "Mail", meta: "08:03", unread: true },
                    { id: "u2", primary: "Dunning sent 14 reminders", secondary: "All delivered; 2 customers paid within the hour", icon: "Bell", meta: "07:30", unread: true },
                    { id: "u3", primary: "Sam Okafor joined Northwind", secondary: "Invited by Alex Morgan", icon: "User", meta: "Nov 26", unread: false },
                  ]}
                />
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  unread puts a dot in its own lane before the leading mark, sets the title in the strong weight and starts the row name with Unread. Pass unread on every row, true or false, so read rows keep the lane and titles line up.
                </p>
              </div>
              <CodeBlock
                code={`<ListView
  label="Inbox"
  items={[
    { id: "u1", primary: "Dana Whit mentioned you on INV-1048", icon: "Mail", meta: "08:03", unread: true },
    { id: "u3", primary: "Sam Okafor joined Northwind", icon: "User", meta: "Nov 26", unread: false },
  ]}
/>`}
              />
            </section>
          </div>
        )}
      </section>
    </div>
  );
}
