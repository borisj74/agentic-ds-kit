"use client";

import { useState } from "react";
import { AppHeader, Button, Drawer, LinkList, NavigationMenu } from "agentic-ds-kit";
import { NisthaLogo } from "../NisthaLogo";
import { GITHUB_URL, NAV_LINKS as LINKS } from "@/lib/home.sample";
import { GitHubMark } from "../ToolLogos";
import styles from "./Home.module.css";

/**
 * The landing page's own top bar (Paper Home J): wordmark, site links and GitHub. It
 * replaces the docs chrome on / only. On narrow screens the links move into a kit Drawer.
 * `stars` is the repo's star count, already formatted, or null below the threshold (lib/github-stars).
 */
export function HomeNav({ stars = null }: { stars?: string | null }) {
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
            <NavigationMenu aria-label="Site" items={LINKS} />
          </span>
        }
        end={
          <span className={styles.navEnd}>
            <span className={styles.navGithub}>
              <Button
                size="md"
                appearance="outline"
                mode="neutral"
                shape="pill"
                iconStart={<GitHubMark size={16} />}
                ariaLabel={stars ? `GitHub, ${stars} stars` : undefined}
                onClick={() => window.open(GITHUB_URL, "_blank", "noopener")}
              >
                {stars ? `GitHub ${stars}` : "GitHub"}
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
