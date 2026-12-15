"use client";

import { useState } from "react";
import { Avatar } from "agentic-ds-kit";
import { AppHeader } from "agentic-ds-kit";
import { Badge } from "agentic-ds-kit";
import { Button } from "agentic-ds-kit";
import { ButtonGroup } from "agentic-ds-kit";
import contract from "agentic-ds-kit/contracts/appheader.json";
import { CodeBlock } from "./CodeBlock";
import { CssVarsTable } from "./CssVarsTable";
import styles from "./ComponentDoc.module.css";
import demo from "./AppHeaderDoc.module.css";
import { DocTabList } from "./DocTabList";
import { DocNotes } from "./DocNotes";
import { SITE_HEADER_CODE, SITE_MENU_CODE, SiteHeaderDemo } from "../_components/SiteHeaderDemo";

const MASTER_CODE = `<AppHeader
  title="Acme"
  mark="A"
  searchPlaceholder="Search"
  searchShortcut="⌘K"
  actions={
    <>
      <Button appearance="ghost" mode="neutral" size="sm" iconStart="Bell" ariaLabel="Notifications" />
      <Button appearance="ghost" mode="neutral" size="sm" iconStart="CircleHelp" ariaLabel="Help" />
    </>
  }
/>`;

const SLOTS_CODE = `<AppHeader
  title="Acme"
  mark="A"
  center={
    <ButtonGroup ariaLabel="View">
      <Button appearance="outline" mode="neutral" size="sm">Board</Button>
      <Button appearance="outline" mode="neutral" size="sm">List</Button>
      <Button appearance="outline" mode="neutral" size="sm">Timeline</Button>
    </ButtonGroup>
  }
  end={
    <>
      <Badge tone="info" size="sm">Beta</Badge>
      <Avatar name="Maya Chen" size="sm" />
    </>
  }
/>`;

const BLOCKS_CODE = `<AppHeader.Root ariaLabel="Acme">
  <AppHeader.Brand mark="A">
    <AppHeader.Title>Acme</AppHeader.Title>
    <Badge tone="info" size="sm">Beta</Badge>
  </AppHeader.Brand>
  <AppHeader.Search placeholder="Search docs" shortcut="⌘K" onSearch={setQuery} />
  <AppHeader.Actions>
    <Button appearance="ghost" mode="neutral" size="sm" iconStart="CircleHelp" ariaLabel="Help" />
    <Avatar name="Maya Chen" size="sm" />
  </AppHeader.Actions>
</AppHeader.Root>`;

function DemoActions() {
  return (
    <>
      <Button appearance="ghost" mode="neutral" size="sm" iconStart="Bell" ariaLabel="Notifications" />
      <Button appearance="ghost" mode="neutral" size="sm" iconStart="CircleHelp" ariaLabel="Help" />
    </>
  );
}

export function AppHeaderDoc() {
  const [tab, setTab] = useState<"preview" | "variants">("preview");
  const [query, setQuery] = useState("");

  return (
    <div>
      <header className={styles.hero}>
        <h2 className={styles.heroTitle}>AppHeader</h2>
        <p className={styles.lede}>
          Top chrome. Letter mark or a logo slot on the start, then site nav or kit Input search,
          kit Buttons on the end. Not PageHeader. Not DocsNav.
        </p>
      </header>

      <section className={styles.master} aria-labelledby="appheader-master">
        <div className={styles.masterHeader}>
          <h2 id="appheader-master" className={styles.masterTitle}>
            Master
          </h2>
          <p className={styles.masterSummary}>
            Site header: brand, NavigationMenu right after it, Log in and Sign up on the end. No
            search, no bottom line. On a phone the links move into a menu Drawer.
          </p>
          <DocTabList value={tab} onChange={(id) => setTab(id as "preview" | "variants")} />
        </div>

        {tab === "preview" ? (
          <div role="tabpanel" aria-label="Preview">
            <div className={`${styles.layout} ${demo.stacked}`}>
              <div className={demo.canvas}>
                <p className={demo.frameLabel}>Desktop</p>
                <div className={demo.bar}>
                  <SiteHeaderDemo />
                </div>
                <p className={demo.frameLabel}>Mobile</p>
                <div className={demo.phone}>
                  <SiteHeaderDemo />
                </div>
              </div>
            </div>
            <DocNotes>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Compose the blocks: NavigationMenu goes in Brand after the title (or after the
                  logo when there is no title), text Buttons in Actions with one primary. Below
                  38rem, hide them with @container appheader and show a ghost Menu Button last in
                  Actions; it opens a Drawer from the top with DocsNav as the link list. Only when
                  the page has no SideNav; with one, the Menu Button stays in the brand cell.
                </p>
              </div>
              <CodeBlock code={SITE_HEADER_CODE} />
            </DocNotes>
            <CssVarsTable cssVars={contract.cssVars} selector={'.myHeader { --appheader-height: var(--space-12); }'} />
          </div>
        ) : (
          <div className={styles.variants} role="tabpanel" aria-label="Variants">
            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Product bar</h2>
              <div className={demo.exampleCanvas}>
                <div className={demo.bar}>
                  <AppHeader
                    title="Acme"
                    mark="A"
                    searchPlaceholder="Search"
                    searchShortcut="⌘K"
                    searchValue={query}
                    onSearch={setQuery}
                    actions={<DemoActions />}
                  />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  The preset: full-bleed product shell bar with search. Default mark is a letter,
                  same idea as SideNav. Pass logo for a custom mark; do not bake a brand SVG into
                  the kit. Page titles stay on PageHeader. Sidebars stay on SideNav or DocsNav.
                </p>
              </div>
              <CodeBlock code={MASTER_CODE} />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Site header on mobile</h2>
              <div className={demo.exampleCanvas}>
                <div className={demo.phone}>
                  <SiteHeaderDemo />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Below 38rem the site nav, Log in and Sign up move into a kit Drawer from the top,
                  behind a ghost Menu Button last in Actions. DocsNav lists the links: a dropdown
                  becomes a collapsing subgroup, and a link click closes the Drawer. The Drawer traps
                  focus, and Close, Escape or a scrim click returns focus to the Menu Button. Only
                  when the page has no SideNav; with one, the Menu Button stays in the brand cell.
                </p>
              </div>
              <CodeBlock code={SITE_MENU_CODE} />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Logo slot</h2>
              <div className={demo.exampleCanvas}>
                <div className={demo.bar}>
                  <AppHeader
                    title="Northwind"
                    logo={<span className={demo.wordmark} aria-hidden>N</span>}
                    searchPlaceholder="Search"
                    searchShortcut="⌘K"
                    actions={<DemoActions />}
                  />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  logo replaces the default letter mark. Consumers pass their own mark. Title still
                  sits beside it.
                </p>
              </div>
              <CodeBlock
                code={`<AppHeader
  title="Northwind"
  logo={<YourMark />}
  searchPlaceholder="Search"
  actions={<>…</>}
/>`}
              />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Icon mark</h2>
              <div className={demo.exampleCanvas}>
                <div className={demo.bar}>
                  <AppHeader title="nVoice" markIcon="Receipt" searchPlaceholder="Search" actions={<DemoActions />} />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  markIcon puts a Lucide icon (name, component, or element) on the brand fill instead
                  of the letter. Same cell, same rail axis. SideNav takes the same prop, so the two
                  marks match. For a real logo use logo.
                </p>
              </div>
              <CodeBlock code={'<AppHeader title="nVoice" markIcon="Receipt" actions={<>…</>} />'} />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>With Avatar</h2>
              <div className={demo.exampleCanvas}>
                <div className={demo.bar}>
                  <AppHeader
                    title="Acme"
                    mark="A"
                    searchPlaceholder="Search"
                    actions={
                      <>
                        <DemoActions />
                        <Avatar name="Maya Chen" size="sm" />
                      </>
                    }
                  />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Identity is kit Avatar in the actions slot. Do not invent a UserMenu cousin.
                </p>
              </div>
              <CodeBlock
                code={`<AppHeader
  title="Acme"
  mark="A"
  actions={
    <>
      <Button appearance="ghost" mode="neutral" size="sm" iconStart="Bell" ariaLabel="Notifications" />
      <Avatar name="Maya Chen" size="sm" />
    </>
  }
/>`}
              />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Search off</h2>
              <div className={demo.exampleCanvas}>
                <div className={demo.bar}>
                  <AppHeader title="Acme" mark="A" search={false} actions={<DemoActions />} />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  Hide search when the shell has no global query. Do not replace it with a local
                  SearchBar.
                </p>
              </div>
              <CodeBlock code={'<AppHeader title="Acme" mark="A" search={false} actions={<>…</>} />'} />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Rounded</h2>
              <div className={demo.exampleCanvas}>
                <AppHeader
                  title="Acme"
                  mark="A"
                  radius="md"
                  searchPlaceholder="Search"
                  searchShortcut="⌘K"
                  actions={<DemoActions />}
                />
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  radius=&quot;md&quot; is radius-surface-md for an inset floating bar. Default none is a
                  flush full-bleed bar.
                </p>
              </div>
              <CodeBlock
                code={'<AppHeader title="Acme" mark="A" radius="md" searchPlaceholder="Search" />'}
              />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Slots</h2>
              <div className={demo.exampleCanvas}>
                <div className={demo.bar}>
                  <AppHeader
                    title="Acme"
                    mark="A"
                    center={
                      <ButtonGroup ariaLabel="View">
                        <Button appearance="outline" mode="neutral" size="sm">Board</Button>
                        <Button appearance="outline" mode="neutral" size="sm">List</Button>
                        <Button appearance="outline" mode="neutral" size="sm">Timeline</Button>
                      </ButtonGroup>
                    }
                    end={
                      <>
                        <Badge tone="info" size="sm">Beta</Badge>
                        <Avatar name="Maya Chen" size="sm" />
                      </>
                    }
                  />
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  start, center and end each replace one region: brand, search, actions. Unset
                  slots keep their default. center stacks under the bar in narrow containers, like
                  search. Compose kit components in slots only. In the app-shell example (npx
                  agentic-ds-kit add app-shell), start also replaces the Menu Button the shell puts
                  in the brand cell on narrow screens, so a header that sets start must place
                  AppShellMenuButton inside it.
                </p>
              </div>
              <CodeBlock code={SLOTS_CODE} />
            </section>

            <section className={styles.example}>
              <h2 className={styles.exampleTitle}>Build your own header</h2>
              <div className={demo.exampleCanvas}>
                <div className={demo.bar}>
                  <AppHeader.Root ariaLabel="Acme">
                    <AppHeader.Brand mark="A">
                      <AppHeader.Title>Acme</AppHeader.Title>
                      <Badge tone="info" size="sm">Beta</Badge>
                    </AppHeader.Brand>
                    <AppHeader.Search placeholder="Search docs" shortcut="⌘K" onSearch={setQuery} />
                    <AppHeader.Actions>
                      <Button appearance="ghost" mode="neutral" size="sm" iconStart="CircleHelp" ariaLabel="Help" />
                      <Avatar name="Maya Chen" size="sm" />
                    </AppHeader.Actions>
                  </AppHeader.Root>
                </div>
              </div>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  The preset is built from these blocks. Root is the labelled header landmark;
                  Brand is the start column (rail-width mark cell, then children); Search, Center
                  or Spacer fill the center; Actions is the labelled end group. Leave the center
                  out and the bar drops to two columns. To start from the preset&apos;s source, run
                  npx agentic-ds-kit add app-header. When the header opens a nav Drawer on small
                  screens, put the Menu Button in Brand&apos;s logo (app-shell&apos;s
                  AppShellMenuButton does this).
                </p>
              </div>
              <CodeBlock code={BLOCKS_CODE} />
            </section>
          </div>
        )}
      </section>
    </div>
  );
}
