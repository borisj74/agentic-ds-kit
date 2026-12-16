"use client";

import { useState } from "react";
import { AppHeader, Button, DocsNav, Drawer, NavigationMenu } from "agentic-ds-kit";
import type { DocsNavItem, NavigationMenuItem } from "agentic-ds-kit";
import { AgentixLogo } from "../components/logos";
import site from "./SiteHeaderDemo.module.css";

/** Site links for the demo. Dropdowns are kit DropdownMenu groups; every entry has an href. */
export const SITE_NAV: NavigationMenuItem[] = [
  {
    id: "products",
    label: "Products",
    groups: [
      {
        items: [
          { id: "analytics", label: "Analytics", href: "#analytics" },
          { id: "automation", label: "Automation", href: "#automation" },
          { id: "reports", label: "Reports", href: "#reports" },
        ],
      },
    ],
  },
  {
    id: "services",
    label: "Services",
    groups: [
      {
        items: [
          { id: "onboarding", label: "Onboarding", href: "#onboarding" },
          { id: "support", label: "Support", href: "#support" },
        ],
      },
    ],
  },
  { id: "pricing", label: "Pricing", href: "#pricing" },
  {
    id: "resources",
    label: "Resources",
    groups: [
      {
        items: [
          { id: "blog", label: "Blog", href: "#blog" },
          { id: "guides", label: "Guides", href: "#guides" },
          { id: "changelog", label: "Changelog", href: "#changelog" },
        ],
      },
    ],
  },
  { id: "about", label: "About", href: "#about" },
];

/**
 * The same links for the narrow menu: a link stays a link, a dropdown becomes a DocsNav subgroup
 * (a disclosure button). DocsNav has one subgroup level, so a dropdown's groups flatten into one
 * list and entries without an href (actions) are left out.
 */
export function toMenuItems(items: NavigationMenuItem[]): DocsNavItem[] {
  return items.map((item) => {
    if (!("groups" in item)) return { label: item.label, href: item.href, active: item.active };
    const links = item.groups.flatMap((group) =>
      group.items.filter((entry) => entry.href).map((entry) => ({ label: entry.label, href: entry.href as string })),
    );
    // The subgroup header is a button and never reads href; the type still asks for one.
    return { label: item.label, href: links[0]?.href ?? "#", items: links };
  });
}

export const SITE_MENU_CODE = `// Below 38rem: last in AppHeader.Actions (no SideNav on the page)
<Button appearance="ghost" mode="neutral" size="lg" iconStart="Menu" ariaLabel="Open menu"
  className="narrowOnly" onClick={() => setOpen(true)} />

<Drawer open={open} title="Menu" side="top" onClose={() => setOpen(false)}
  footer={<><Button appearance="outline" mode="neutral">Log in</Button>
          <Button appearance="solid" mode="primary">Sign up</Button></>}>
  {/* Links stay links; a dropdown becomes a collapsing subgroup */}
  <DocsNav aria-label="Site" items={menuItems} className="menuList" onClick={closeOnLink} />
</Drawer>`;

export const SITE_HEADER_CODE = `<AppHeader.Root ariaLabel="Acme" className="siteHeader">
  <AppHeader.Brand logo={<AgentixLogo />}>
    <AppHeader.Title>Acme</AppHeader.Title>
    <NavigationMenu items={items} className="wideOnly" />
  </AppHeader.Brand>
  <AppHeader.Actions>
    <Button appearance="outline" mode="neutral" className="wideOnly">Log in</Button>
    <Button appearance="solid" mode="primary" className="wideOnly">Sign up</Button>
    <Button appearance="ghost" mode="neutral" size="lg" iconStart="Menu" ariaLabel="Open menu"
      className="narrowOnly" onClick={() => setOpen(true)} />
  </AppHeader.Actions>
</AppHeader.Root>
<Drawer open={open} title="Menu" side="top" onClose={() => setOpen(false)}
  footer={<><Button appearance="outline" mode="neutral">Log in</Button>
          <Button appearance="solid" mode="primary">Sign up</Button></>}>
  <DocsNav aria-label="Site" items={menuItems} className="menuList" onClick={closeOnLink} />
</Drawer>

/* CSS */
.siteHeader {
  --appheader-max-width: var(--grid-width-lg);
  --appheader-padding-inline-start: var(--space-8);
  --appheader-padding-inline: var(--space-8);
  --appheader-brand-width: var(--space-8);
  --appheader-title-size: var(--type-size-ui-sm);
  --appheader-border-color: transparent;
}
.siteHeader .narrowOnly { display: none; }
@container appheader (max-width: 38rem) {
  .siteHeader > * { --appheader-padding-inline: var(--space-3); }
  .siteHeader .wideOnly { display: none; }
  .siteHeader .narrowOnly { display: inline-flex; }
}
.menuList {
  --docsnav-width: 100%;
  --docsnav-padding: var(--space-2);
  --docsnav-background: transparent;
}`;

/**
 * Marketing-site top bar: brand, site nav right after it, Log in and one Sign up at the end, no
 * search and no bottom line. Below 38rem the nav and buttons move into a Drawer from the top
 * behind a Menu Button at the end (no SideNav on the page).
 */
export function SiteHeaderDemo({ className }: { className?: string }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <>
      <AppHeader.Root ariaLabel="Acme" className={`${site.siteHeader}${className ? ` ${className}` : ""}`}>
        <AppHeader.Brand logo={<AgentixLogo />}>
          <AppHeader.Title>Acme</AppHeader.Title>
          <NavigationMenu items={SITE_NAV} className={site.wideOnly} />
        </AppHeader.Brand>
        <AppHeader.Actions>
          <Button appearance="outline" mode="neutral" className={site.wideOnly}>
            Log in
          </Button>
          <Button appearance="solid" mode="primary" className={site.wideOnly}>
            Sign up
          </Button>
          <Button
            appearance="ghost"
            mode="neutral"
            size="lg"
            iconStart="Menu"
            ariaLabel="Open menu"
            className={site.narrowOnly}
            onClick={() => setOpen(true)}
          />
        </AppHeader.Actions>
      </AppHeader.Root>
      <Drawer
        open={open}
        title="Menu"
        side="top"
        onClose={close}
        footer={
          <>
            <Button appearance="outline" mode="neutral" onClick={close}>
              Log in
            </Button>
            <Button appearance="solid" mode="primary" onClick={close}>
              Sign up
            </Button>
          </>
        }
      >
        <DocsNav
          aria-label="Site"
          items={toMenuItems(SITE_NAV)}
          className={site.menuList}
          onClick={(event) => {
            // A link closes the menu; a subgroup header (a button) only opens or closes its list.
            if ((event.target as HTMLElement).closest("a")) close();
          }}
        />
      </Drawer>
    </>
  );
}
