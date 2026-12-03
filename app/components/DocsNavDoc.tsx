"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { DocsNav } from "agentic-ds-kit";
import { PLAYGROUND_DOCSNAV_DEMO_GROUPS } from "@/lib/playground-nav";
import contract from "agentic-ds-kit/contracts/docsnav.json";
import { CodeBlock } from "./CodeBlock";
import { CssVarsTable } from "./CssVarsTable";
import styles from "./ComponentDoc.module.css";
import demo from "./DocsNavDoc.module.css";
import { DocTabList } from "./DocTabList";
import { DocNotes } from "./DocNotes";

const CODE = `<DocsNav title="Nistha" groups={[{ label: 'Components', items: [{ href: '/components#button', label: 'Button', active: true }] }]} />`;

const FLAT_ITEMS = [
  { href: "/patterns/list-detail", label: "Launch brief", active: true },
  { href: "/patterns/list-detail", label: "QA checklist" },
  { href: "/patterns/list-detail", label: "Release notes" },
];

const FOOTER_LINKS = [
  { href: "https://github.com/borisj74/agentic-ds-kit", label: "GitHub", external: true },
  { href: "https://www.npmjs.com/package/agentic-ds-kit", label: "npm package", external: true },
];

const FOOTER_CODE = `<DocsNav
  title="Sprint 24"
  items={items}
  footerLinks={[
    { href: "https://github.com/acme/kit", label: "GitHub", external: true },
    { href: "/changes", label: "Changes" },
  ]}
/>`;

const THEMED_STYLE = {
  "--docsnav-item-radius": "var(--radius-pill)",
  "--docsnav-item-active-background": "var(--surface-brand-subtle)",
  "--docsnav-item-active-text": "var(--text-brand)",
} as CSSProperties;

const THEMED_CODE = `.myNav {
  --docsnav-item-radius: var(--radius-pill);
  --docsnav-item-active-background: var(--surface-brand-subtle);
  --docsnav-item-active-text: var(--text-brand);
}

<DocsNav className="myNav" title="Sprint 24" items={items} />`;

const GLIDE_PAGES = ["Launch brief", "QA checklist", "Release notes", "Retro"];

/** Same-page hash links, so a click moves the current page without leaving the docs. */
function GlideDemo() {
  const [current, setCurrent] = useState(GLIDE_PAGES[0]);
  useEffect(() => {
    function onHash() {
      const hit = GLIDE_PAGES.find((label) => window.location.hash === `#glide-${label.toLowerCase().replace(/ /g, "-")}`);
      if (hit) setCurrent(hit);
    }
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
  const items = GLIDE_PAGES.map((label) => ({
    href: `#glide-${label.toLowerCase().replace(/ /g, "-")}`,
    label,
    active: label === current,
  }));
  return <DocsNav title="Sprint 24" items={items} aria-label="Glide demo" />;
}

export function DocsNavDoc() {
  const [tab, setTab] = useState<"preview" | "variants">("preview");

  return (
    <div>
      <header className={styles.hero}>
        <h2 className={styles.heroTitle}>DocsNav</h2>
        <p className={styles.lede}>
          Vertical sidebar for the docs catalog: text-only rows, a grouped catalog or a flat list.
          For product chrome use SideNav. Not AppHeader. Formerly AppNav.
        </p>
      </header>

      <section className={styles.master} aria-labelledby="docsnav-master">
        <div className={styles.masterHeader}>
          <h2 id="docsnav-master" className={styles.masterTitle}>
            Master
          </h2>
          <p className={styles.masterSummary}>
            Groups collapse one at a time. Active leaf uses aria-current=page.
          </p>
          <DocTabList value={tab} onChange={(id) => setTab(id as "preview" | "variants")} />
        </div>

        {tab === "preview" ? (
          <div role="tabpanel" aria-label="Preview">
            <div className={styles.layout}>
              <div className={demo.canvas}>
                <div className={demo.nav}>
                  <DocsNav title="Nistha" groups={PLAYGROUND_DOCSNAV_DEMO_GROUPS} />
                </div>
              </div>
            </div>
            <DocNotes>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Use for a docs or catalog sidebar only. Product app chrome is SideNav. Use
                  NavigationMenu for horizontal site nav. Use Tabs for in-page panels.
                </p>
              </div>
              <CodeBlock code={CODE} />
            </DocNotes>
            <CssVarsTable cssVars={contract.cssVars} selector={'.myNav { --docsnav-width: var(--layout-sidebar); }'} />
          </div>
        ) : (
          <div className={styles.variants} role="tabpanel" aria-label="Variants">
            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Gliding highlight</h2>
              <div className={`${styles.exampleCanvas} ${demo.exampleCanvas}`}>
                <div className={demo.nav}>
                  <GlideDemo />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Hover the links: the hover fill glides between them. Click a link: the current-page pill glides to it. Keyboard focus moves the hover fill the same way. With reduced motion turned on, both jump with no slide.
                </p>
              </div>
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Grouped catalog</h2>
              <div className={`${styles.exampleCanvas} ${demo.exampleCanvas}`}>
                <div className={demo.nav}>
                  <DocsNav title="Nistha" groups={PLAYGROUND_DOCSNAV_DEMO_GROUPS} />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Groups for docs and playground IA. Only one group is open at a time.
                </p>
              </div>
            </section>
            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Flat list</h2>
              <div className={`${styles.exampleCanvas} ${demo.exampleCanvas}`}>
                <div className={demo.nav}>
                  <DocsNav title="Sprint 24" items={FLAT_ITEMS} />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  items is a small list for list-detail shells. Ignored when groups is set.
                </p>
              </div>
              <CodeBlock
                code={`<DocsNav
  title="Sprint 24"
  items={[
    { href: "/patterns/list-detail", label: "Launch brief", active: true },
    { href: "/patterns/list-detail", label: "QA checklist" },
  ]}
/>`}
              />
            </section>
            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Footer links</h2>
              <div className={`${styles.exampleCanvas} ${demo.exampleCanvas}`}>
                <div className={demo.nav}>
                  <DocsNav title="Sprint 24" items={FLAT_ITEMS} footerLinks={FOOTER_LINKS} />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  footerLinks puts outside links under a hairline at the bottom. external ones open a
                  new tab with the external icon and say so to screen readers. Leave it out for no footer.
                </p>
              </div>
              <CodeBlock code={FOOTER_CODE} />
            </section>
            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Variables</h2>
              <div className={`${styles.exampleCanvas} ${demo.exampleCanvas}`}>
                <div className={demo.nav}>
                  <DocsNav title="Sprint 24" items={FLAT_ITEMS} style={THEMED_STYLE} />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Restyle with the component variables, set to semantic tokens. Structure, active
                  state and aria-current stay with the kit.
                </p>
              </div>
              <CodeBlock code={THEMED_CODE} />
            </section>
          </div>
        )}
      </section>
    </div>
  );
}
