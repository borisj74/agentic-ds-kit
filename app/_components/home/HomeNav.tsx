"use client";

import { useEffect, useState } from "react";
import { AppHeader, Button, Drawer, LinkList, NavigationMenu, SegmentedControl } from "agentic-ds-kit";
import { NisthaLogo } from "../NisthaLogo";
import { GITHUB_URL, NAV_LINKS as LINKS } from "@/lib/home.sample";
import { useHomeMode, useSetHomeMode } from "./HomeTheme";
import styles from "./Home.module.css";

const MODES = [
  { value: "light", label: "Light", icon: "Sun" as const },
  { value: "dark", label: "Dark", icon: "Moon" as const },
];

/**
 * The in-page link (#how-it-works, #install) whose section the reader is in: the last one whose
 * top has passed the upper third of the window. Null above the first.
 */
function useActiveSection(hashes: string[]): string | null {
  const [active, setActive] = useState<string | null>(null);
  const key = hashes.join(" ");
  useEffect(() => {
    const targets = key.split(" ").filter(Boolean);
    const update = () => {
      const line = window.innerHeight / 3;
      let current: string | null = null;
      for (const hash of targets) {
        const section = document.querySelector(hash);
        if (!section) continue;
        const { top, bottom } = section.getBoundingClientRect();
        if (top <= line && bottom > line) current = hash;
      }
      setActive(current);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [key]);
  return active;
}

/**
 * The landing page's own top bar: wordmark, the site links in one pill (the section you are in marked), an
 * icon-only light and dark switch and GitHub. It
 * replaces the docs chrome on / only. On narrow screens the links move into a kit Drawer.
 * `stars` is the repo's star count, already formatted, or null below the threshold (lib/github-stars).
 */
export function HomeNav({ stars = null }: { stars?: string | null }) {
  const [open, setOpen] = useState(false);
  const active = useActiveSection(LINKS.map((link) => link.href).filter((href) => href.startsWith("#")));
  const mode = useHomeMode();
  const setMode = useSetHomeMode();

  return (
    <>
      <AppHeader
        className={styles.nav}
        ariaLabel="Nistha"
        start={<NisthaLogo />}
        search={false}
        center={
          <span className={styles.navLinks}>
            <NavigationMenu aria-label="Site" items={LINKS.map((link) => ({ ...link, active: link.href === active }))} />
          </span>
        }
        end={
          <span className={styles.navEnd}>
            <SegmentedControl
              className={styles.navMode}
              ariaLabel="Light or dark"
              size="sm"
              items={MODES}
              value={mode}
              onChange={(value) => setMode(value === "dark" ? "dark" : "light")}
            />
            <span className={styles.navGithub}>
              <Button
                size="sm"
                appearance="outline"
                mode="neutral"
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
