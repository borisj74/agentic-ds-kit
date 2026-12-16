"use client";

import { useState } from "react";
import { AppHeader, Button, Drawer, LinkList, NavigationMenu } from "agentic-ds-kit";
import { NisthaLogo } from "../NisthaLogo";
import { GITHUB_URL, NAV_LINKS as LINKS } from "@/lib/home.sample";
import styles from "./Home.module.css";

/**
 * The landing page's own top bar (Paper Home J): wordmark, site links and GitHub. It
 * replaces the docs chrome on / only. On narrow screens the links move into a kit Drawer.
 */
export function HomeNav() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <AppHeader
        className={styles.nav}
        ariaLabel="Nistha"
        start={<NisthaLogo />}
        search={false}
        center={
          <span className={styles.navLinks}>
            <span className={styles.navBar}>
              <NavigationMenu aria-label="Site" items={LINKS} />
            </span>
          </span>
        }
        end={
          <span className={styles.navEnd}>
            <span className={styles.navGithub}>
              <Button size="sm" appearance="outline" mode="neutral" shape="pill" onClick={() => window.open(GITHUB_URL, "_blank", "noopener")}>
                GitHub
              </Button>
            </span>
            <span className={styles.navMenu}>
              <Button
                size="lg"
                appearance="ghost"
                mode="neutral"
                iconStart="Menu"
                ariaLabel="Open navigation"
                aria-haspopup="dialog"
                aria-expanded={open}
                onClick={() => setOpen(true)}
              />
            </span>
          </span>
        }
      />
      <Drawer open={open} title="Navigation" side="left" size="sm" onClose={() => setOpen(false)}>
        {open ? (
          <LinkList
            label="Site"
            items={[...LINKS, { id: "github", label: "GitHub", href: GITHUB_URL, external: true }]}
          />
        ) : null}
      </Drawer>
    </>
  );
}
