"use client";

import { useState } from "react";
import { Users } from "lucide-react";
import type { BreadcrumbItem } from "agentic-ds-kit";
import { Badge } from "agentic-ds-kit";
import { Button } from "agentic-ds-kit";
import { GridBackground } from "agentic-ds-kit";
import { PageHeader } from "agentic-ds-kit";
import type { PageHeaderProps } from "agentic-ds-kit";
import { Tabs } from "agentic-ds-kit";
import { CodeBlock } from "./CodeBlock";
import styles from "./ComponentDoc.module.css";
import { DocTabList } from "./DocTabList";
import { DocNotes } from "./DocNotes";
import { ControlsPanel, SwitchControl } from "./ControlsPanel";

const MASTER_TITLE = "Aurora";
const MASTER_SUBTITLE = "Campaign settings and collaborators.";

const MASTER_BREADCRUMBS: BreadcrumbItem[] = [
  { label: "Home", href: "#" },
  { label: "Projects", href: "#" },
  { label: "Aurora" },
];

const COLLAPSED_BREADCRUMBS: BreadcrumbItem[] = [
  { label: "Home", href: "#" },
  { label: "Dashboard", href: "#" },
  { label: "Projects", href: "#" },
  { label: "Campaigns", href: "#" },
  { label: "Aurora" },
];

const INVOICES_HEADER: PageHeaderProps = {
  title: "Invoices",
  subtitle: "Bills sent to customers this quarter.",
  breadcrumbs: [
    { label: "Billing", href: "#" },
    { label: "Invoices" },
  ],
  overflowActions: [{ id: "export", label: "Export", icon: "Download", onSelect: () => {} }],
  actions: <Button iconStart="Plus">New invoice</Button>,
  tabs: (
    <Tabs
      ariaLabel="Invoice views"
      overflow="more"
      defaultValue="all"
      items={[
        { id: "all", label: "All" },
        { id: "overdue", label: "Overdue", count: 3 },
        { id: "drafts", label: "Drafts", count: 5 },
        { id: "paid", label: "Paid" },
      ]}
    />
  ),
};

const PROFILE_HEADER: PageHeaderProps = {
  title: "Maya Chen",
  subtitle: "@maya · Product designer · Lisbon",
  avatar: { name: "Maya Chen", src: "/faces/maya-chen.jpg" },
  overflowActions: [{ id: "share", label: "Share profile", icon: "Share2", onSelect: () => {} }],
  actions: <Button iconStart="Pencil">Edit profile</Button>,
};

const PROFILE_COVER_HEADER: PageHeaderProps = {
  ...PROFILE_HEADER,
  breadcrumbs: [
    { label: "People", href: "#" },
    { label: "Maya Chen" },
  ],
  cover: <GridBackground variant="dots" inverse />,
  tabs: (
    <Tabs
      ariaLabel="Profile views"
      defaultValue="overview"
      items={[
        { id: "overview", label: "Overview" },
        { id: "activity", label: "Activity" },
        { id: "settings", label: "Settings" },
      ]}
    />
  ),
};

function itemsCode(items: BreadcrumbItem[]): string {
  const inner = items
    .map((item) =>
      item.href
        ? `{ label: "${item.label}", href: "${item.href}" }`
        : `{ label: "${item.label}" }`,
    )
    .join(", ");
  return `[${inner}]`;
}

function masterCode(showBreadcrumb: boolean, showActions: boolean): string {
  const lines = ["<PageHeader", `  title="${MASTER_TITLE}"`, `  subtitle="${MASTER_SUBTITLE}"`];
  if (showBreadcrumb) lines.push(`  breadcrumbs={${itemsCode(MASTER_BREADCRUMBS)}}`);
  if (showActions) {
    lines.push(
      "  actions={",
      "    <>",
      '      <Button appearance="outline" mode="neutral">Edit</Button>',
      "      <Button>Save</Button>",
      "    </>",
      "  }",
    );
  }
  lines.push("/>");
  return lines.join("\n");
}

export function PageHeaderDoc() {
  const [tab, setTab] = useState<"preview" | "variants">("preview");
  const [showBreadcrumb, setShowBreadcrumb] = useState(true);
  const [showActions, setShowActions] = useState(true);

  return (
    <div>
      <header className={styles.hero}>
        <h2 className={styles.heroTitle}>PageHeader</h2>
        <p className={styles.lede}>
          Page title block. Optional Breadcrumb trail above. Actions take kit Buttons or other controls, such as a search Input; one primary at most. One piece. Not
          a Breadcrumb cousin.
        </p>
      </header>

      <section className={styles.master} aria-labelledby="pageheader-master">
        <div className={styles.masterHeader}>
          <h2 id="pageheader-master" className={styles.masterTitle}>
            Master
          </h2>
          <p className={styles.masterSummary}>
            Toggle the trail and actions. Title stays required. One primary action.
          </p>
          <DocTabList value={tab} onChange={(id) => setTab(id as "preview" | "variants")} />
        </div>

        {tab === "preview" ? (
          <div role="tabpanel" aria-label="Preview">
            <div className={styles.layout}>
              <div className={styles.canvas}>
                <div className={styles.previewPage}>
                  <PageHeader
                    title={MASTER_TITLE}
                    subtitle={MASTER_SUBTITLE}
                    breadcrumbs={showBreadcrumb ? MASTER_BREADCRUMBS : undefined}
                    actions={
                      showActions ? (
                        <>
                          <Button appearance="outline" mode="neutral">Edit</Button>
                          <Button>Save</Button>
                        </>
                      ) : undefined
                    }
                  />
                </div>
              </div>
              <ControlsPanel>
                <SwitchControl
                  label="Structure"
                  items={[
                    { label: "Breadcrumb", checked: showBreadcrumb, onChange: setShowBreadcrumb },
                    { label: "Actions", checked: showActions, onChange: setShowActions },
                  ]}
                />
              </ControlsPanel>
            </div>
            <DocNotes>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Compose Breadcrumb for the path; keep one primary action. PageHeader is the title
                  block. Path-only still belongs on Breadcrumb alone.
                </p>
              </div>
              <CodeBlock code={masterCode(showBreadcrumb, showActions)} />
            </DocNotes>
          </div>
        ) : (
          <div className={styles.variants} role="tabpanel" aria-label="Variants">
            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>User profile</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewPage}>
                  <PageHeader {...PROFILE_HEADER} />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  avatar puts a kit Avatar (always xl) beside the title. Its name matches the title, so
                  screen readers skip it and hear the h1 once. Put the handle and place in subtitle.
                </p>
              </div>
              <CodeBlock
                code={`<PageHeader
  title="Maya Chen"
  subtitle="@maya · Product designer · Lisbon"
  avatar={{ name: "Maya Chen", src: "/faces/maya-chen.jpg" }}
  overflowActions={[{ id: "share", label: "Share profile", icon: "Share2", onSelect: share }]}
  actions={<Button iconStart="Pencil">Edit profile</Button>}
/>`}
              />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Profile with cover</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewPage}>
                  <PageHeader {...PROFILE_COVER_HEADER} />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  cover takes a decorative img (alt=&quot;&quot;), picture or backdrop. PageHeader hides it from
                  screen readers, sets its height and corners, and lifts the avatar onto its bottom edge
                  with a page-coloured ring. Inside a Card that ring shows in the page colour.
                </p>
              </div>
              <CodeBlock
                code={`<PageHeader
  title="Maya Chen"
  subtitle="@maya · Product designer · Lisbon"
  breadcrumbs={[{ label: "People", href: "#" }, { label: "Maya Chen" }]}
  avatar={{ name: "Maya Chen", src: "/faces/maya-chen.jpg" }}
  cover={<img src="/covers/maya.jpg" alt="" />}
  actions={<Button iconStart="Pencil">Edit profile</Button>}
  tabs={<Tabs items={[{ id: "overview", label: "Overview" }, { id: "activity", label: "Activity" }, { id: "settings", label: "Settings" }]} />}
/>`}
              />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Company page</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewPage}>
                  <PageHeader
                    title="Northwind Traders"
                    subtitle={
                      <>
                        <Badge tone="info">Customer</Badge> <Badge>Enterprise</Badge> · Since March 2024
                      </>
                    }
                    avatar={{ name: "Northwind Traders", shape: "square" }}
                    overflowActions={[{ id: "export", label: "Export", icon: "Download", onSelect: () => {} }]}
                    actions={
                      <>
                        <Button appearance="outline" mode="neutral">Contact</Button>
                        <Button iconStart="Plus">New invoice</Button>
                      </>
                    }
                  />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  An organisation gets shape=&quot;square&quot;. Status Badges go inline in subtitle; keep
                  one primary Button.
                </p>
              </div>
              <CodeBlock
                code={`<PageHeader
  title="Northwind Traders"
  subtitle={<><Badge tone="info">Customer</Badge> <Badge>Enterprise</Badge> · Since March 2024</>}
  avatar={{ name: "Northwind Traders", shape: "square" }}
  overflowActions={[{ id: "export", label: "Export", icon: "Download", onSelect: exportCsv }]}
  actions={
    <>
      <Button appearance="outline" mode="neutral">Contact</Button>
      <Button iconStart="Plus">New invoice</Button>
    </>
  }
/>`}
              />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Compact profile on a phone</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewPage} style={{ maxWidth: "24rem" }}>
                  <PageHeader {...PROFILE_COVER_HEADER} />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Below 40rem the cover gets shorter and the title moves under the avatar. The trail
                  becomes one back step and secondary actions fold into the ⋯ menu. Without a cover the
                  avatar stays beside the title.
                </p>
              </div>
              <CodeBlock code={"<PageHeader {...profileWithCover} />"} />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Tabs and overflow actions</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewPage}>
                  <div className={styles.previewPage}>
                    <PageHeader {...INVOICES_HEADER} />
                  </div>
                  <div className={styles.previewPage} style={{ maxWidth: "24rem" }}>
                    <PageHeader {...INVOICES_HEADER} />
                  </div>
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Pass page Tabs to tabs so they sit in the header region. Secondary actions go in
                  overflowActions: outline Buttons when there is room, one ⋯ menu when the header is
                  narrower than 40rem. The labelled primary stays, and the trail shrinks to one back step.
                </p>
              </div>
              <CodeBlock
                code={`<PageHeader
  title="Invoices"
  subtitle="Bills sent to customers this quarter."
  breadcrumbs={[{ label: "Billing", href: "#" }, { label: "Invoices" }]}
  overflowActions={[{ id: "export", label: "Export", icon: "Download", onSelect: exportCsv }]}
  actions={<Button iconStart="Plus">New invoice</Button>}
  tabs={
    <Tabs
      overflow="more"
      items={[
        { id: "all", label: "All" },
        { id: "overdue", label: "Overdue", count: 3 },
        { id: "drafts", label: "Drafts", count: 5 },
        { id: "paid", label: "Paid" },
      ]}
    />
  }
/>`}
              />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Title only</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewPage}>
                  <PageHeader title={MASTER_TITLE} />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Title is the only required piece. Add a trail, subtitle, or actions when the page
                  needs them.
                </p>
              </div>
              <CodeBlock code={'<PageHeader title="Aurora" />'} />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Scope line with an icon</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewPage}>
                  <PageHeader
                    title="General"
                    subtitle={
                      <>
                        <Users aria-hidden />
                        Applies to everyone in Northwind
                      </>
                    }
                  />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  subtitle takes a string or inline nodes. A leading lucide icon is muted, 16px and
                  centred on the text. Keep it to one line: no blocks, lists or buttons.
                </p>
              </div>
              <CodeBlock
                code={`<PageHeader
  title="General"
  subtitle={
    <>
      <Users aria-hidden />
      Applies to everyone in Northwind
    </>
  }
/>`}
              />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Collapsed trail</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewPage}>
                  <PageHeader
                    title={MASTER_TITLE}
                    subtitle={MASTER_SUBTITLE}
                    breadcrumbs={COLLAPSED_BREADCRUMBS}
                    breadcrumbMaxItems={3}
                  />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Pass breadcrumbMaxItems through to Breadcrumb. Long trails collapse to the first
                  crumb, an ellipsis, then the last crumbs.
                </p>
              </div>
              <CodeBlock
                code={`<PageHeader
  title="Aurora"
  subtitle="Campaign settings and collaborators."
  breadcrumbMaxItems={3}
  breadcrumbs={[
    { label: "Home", href: "#" },
    { label: "Dashboard", href: "#" },
    { label: "Projects", href: "#" },
    { label: "Campaigns", href: "#" },
    { label: "Aurora" },
  ]}
/>`}
              />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Slash separator</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewPage}>
                  <PageHeader
                    title={MASTER_TITLE}
                    breadcrumbs={MASTER_BREADCRUMBS}
                    breadcrumbSeparator="slash"
                  />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  breadcrumbSeparator is passed through to Breadcrumb. Chevron is the default.
                </p>
              </div>
              <CodeBlock
                code={`<PageHeader
  title="Aurora"
  breadcrumbSeparator="slash"
  breadcrumbs={[{ label: "Home", href: "#" }, { label: "Projects", href: "#" }, { label: "Aurora" }]}
/>`}
              />
            </section>
          </div>
        )}
      </section>
    </div>
  );
}
