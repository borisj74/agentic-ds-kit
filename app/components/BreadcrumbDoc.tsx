"use client";

import { useState } from "react";
import { Breadcrumb } from "agentic-ds-kit";
import type { BreadcrumbItem } from "agentic-ds-kit";
import { PageHeader } from "agentic-ds-kit";
import { CodeBlock } from "./CodeBlock";
import styles from "./ComponentDoc.module.css";
import { DocTabList } from "./DocTabList";
import { DocNotes } from "./DocNotes";

const BASIC_ITEMS: BreadcrumbItem[] = [
  { label: "Home", href: "#" },
  { label: "Components", href: "#" },
  { label: "Breadcrumb" },
];

const HOME_ICON_ITEMS: BreadcrumbItem[] = [
  { label: "Home", href: "#", icon: "House", iconOnly: true },
  { label: "Dashboard" },
];

const SIX_ITEMS: BreadcrumbItem[] = [
  { label: "Home", href: "#" },
  { label: "Dashboard", href: "#" },
  { label: "Projects", href: "#" },
  { label: "Aurora", href: "#" },
  { label: "Team", href: "#" },
  { label: "Settings" },
];

export function BreadcrumbDoc() {
  const [tab, setTab] = useState<"preview" | "variants">("preview");

  return (
    <div>
      <header className={styles.hero}>
        <h2 className={styles.heroTitle}>Breadcrumb</h2>
        <p className={styles.lede}>Path of links. Not PageHeader. Not DocsNav.</p>
      </header>

      <section className={styles.master} aria-labelledby="breadcrumb-master">
        <div className={styles.masterHeader}>
          <h2 id="breadcrumb-master" className={styles.masterTitle}>
            Master
          </h2>
          <p className={styles.masterSummary}>
            Three crumbs with chevrons. Current page is never a link. Variants shows slash and collapsed trails.
          </p>
          <DocTabList value={tab} onChange={(id) => setTab(id as "preview" | "variants")} />
        </div>

        {tab === "preview" ? (
          <div role="tabpanel" aria-label="Preview">
            <div className={styles.layout}>
              <div className={styles.canvas}>
                <div className={styles.previewRow}>
                  <Breadcrumb items={BASIC_ITEMS} ariaLabel="Breadcrumb example" />
                </div>
              </div>
            </div>
            <DocNotes>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Breadcrumb for the path to this page. PageHeader composes Breadcrumb when the page
                  also needs a title. DocsNav for the sidebar. Last crumb is the current page and is
                  not a link. The nav is named Breadcrumb; set ariaLabel to translate it or when a page
                  has two.
                </p>
              </div>
              <CodeBlock
                code={`<Breadcrumb
  items={[{ label: "Home", href: "#" }, { label: "Components", href: "#" }, { label: "Breadcrumb" }]}
  ariaLabel="Breadcrumb example"
/>`}
              />
            </DocNotes>
          </div>
        ) : (
          <div className={styles.variants} role="tabpanel" aria-label="Variants">
            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Basic</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewRow}>
                  <Breadcrumb items={BASIC_ITEMS} ariaLabel="Basic example" />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Three crumbs with the default chevron. Ancestors link; the current page does not.
                </p>
              </div>
              <CodeBlock
                code={'<Breadcrumb items={[{ label: "Home", href: "#" }, { label: "Components", href: "#" }, { label: "Breadcrumb" }]} />'}
              />
            </section>
            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Slash</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewRow}>
                  <Breadcrumb items={BASIC_ITEMS} separator="slash" ariaLabel="Slash example" />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Use separator slash when the trail should read as a path, not a chevron sequence.
                </p>
              </div>
              <CodeBlock
                code={'<Breadcrumb separator="slash" items={[{ label: "Home", href: "#" }, { label: "Components", href: "#" }, { label: "Breadcrumb" }]} />'}
              />
            </section>
            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Home icon</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewRow}>
                  <Breadcrumb items={HOME_ICON_ITEMS} ariaLabel="Home icon example" />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  icon adds a Lucide icon before a crumb; iconOnly shows just the icon, as for a Home
                  house. label is still required: it is the link&apos;s accessible name and hover title.
                </p>
              </div>
              <CodeBlock
                code={`<Breadcrumb
  items={[
    { label: "Home", href: "/", icon: "House", iconOnly: true },
    { label: "Dashboard" },
  ]}
/>`}
              />
            </section>
            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Collapsed</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewRow}>
                  <Breadcrumb items={SIX_ITEMS} maxItems={4} ariaLabel="Collapsed example" />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  When the trail is long, maxItems shows the first crumb, an ellipsis, then the last
                  crumbs. The ellipsis is visual only — not a menu.
                </p>
              </div>
              <CodeBlock
                code={`<Breadcrumb
  maxItems={4}
  items={[
    { label: "Home", href: "#" },
    { label: "Dashboard", href: "#" },
    { label: "Projects", href: "#" },
    { label: "Aurora", href: "#" },
    { label: "Team", href: "#" },
    { label: "Settings" },
  ]}
/>`}
              />
            </section>
            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>With PageHeader</h2>
              <div className={styles.exampleCanvas}>
                <div className={styles.previewFill}>
                  <PageHeader
                    title="Breadcrumb"
                    subtitle="Path to this page"
                    breadcrumbs={BASIC_ITEMS}
                  />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  PageHeader composes Breadcrumb when the page also needs a title.
                </p>
              </div>
              <CodeBlock
                code={`<PageHeader
  title="Breadcrumb"
  subtitle="Path to this page"
  breadcrumbs={[{ label: "Home", href: "#" }, { label: "Components", href: "#" }, { label: "Breadcrumb" }]}
/>`}
              />
            </section>
          </div>
        )}
      </section>
    </div>
  );
}
