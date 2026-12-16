"use client";

import NextLink from "next/link";
import type { ReactNode } from "react";
import { Badge, Button, Link, ListView, Scorecard, Tag, ToolCallCard } from "agentic-ds-kit";
import type { HomeCounts } from "@/lib/home-counts";
import { ScaledFrame } from "../PatternPreview";
import { useHomeMode } from "./HomeTheme";
import styles from "./Home.module.css";

const TONES = ["neutral", "brand", "success", "warning", "danger", "info"] as const;

type Tile = { id: string; title: string; text: string; href: string; preview: ReactNode };

/**
 * Everything here is free: one tile per level with a live preview, its count and a link to its
 * docs page. Blocks, patterns and screens preview through the docs' own frames, mounted near the viewport.
 */
export function HomeFree({ counts }: { counts: HomeCounts }) {
  const mode = useHomeMode();

  const tiles: Tile[] = [
    {
      id: "atoms",
      title: `${counts.atoms} atoms`,
      text: "Buttons, badges, tags and the other single parts",
      href: "/components",
      preview: (
        <div className={styles.row}>
          <Button size="sm" appearance="outline" mode="neutral">
            Approve
          </Button>
          <Badge tone="success">Done</Badge>
          <Tag size="sm">billing</Tag>
        </div>
      ),
    },
    {
      id: "molecules",
      title: `${counts.molecules} molecules`,
      text: "Small groups, like a scorecard or a labelled field",
      href: "/components",
      preview: <Scorecard size="sm" label="Monthly revenue" value="$48.2k" delta="+4.1%" trend="up" goodWhen="up" />,
    },
    {
      id: "organisms",
      title: `${counts.organisms} organisms`,
      text: "Lists, tables and panels built from molecules",
      href: "/components",
      preview: (
        <ListView
          label="Agents"
          size="sm"
          items={[
            { id: "tax", primary: "Tax checker", secondary: "Running, 41 of 44" },
            { id: "docs", primary: "Docs sweep", secondary: "Done, 12 files" },
          ]}
        />
      ),
    },
    {
      id: "agents",
      title: "Agent UI parts",
      text: "Tool calls, approvals and traces for agent screens",
      href: "/components",
      preview: <ToolCallCard name="review_ui" summary="Checking 4 files" status="running" args={{ path: "app/billing" }} />,
    },
    {
      id: "blocks",
      title: `${counts.blocks} blocks`,
      text: "Whole areas of a screen, like an agent overview",
      href: "/blocks",
      preview: (
        <ScaledFrame src={`/frame/blocks/agent-overview?mode=${mode}`} title="Agent overview block" interactive={false} crop={0.5} deferUntilVisible />
      ),
    },
    {
      id: "patterns",
      title: `${counts.patterns} patterns`,
      text: "Page layouts you copy into the app and change",
      href: "/patterns",
      preview: (
        <ScaledFrame src={`/frame/patterns/dashboard?mode=${mode}`} title="Dashboard pattern" interactive={false} crop={0.5} deferUntilVisible />
      ),
    },
    {
      id: "screens",
      title: `${counts.screens} screens`,
      text: "Complete pages you import and pass data to",
      href: "/screens",
      preview: (
        <ScaledFrame src={`/frame/screens/settings-preferences?mode=${mode}`} title="Settings screen" interactive={false} crop={0.5} deferUntilVisible />
      ),
    },
    {
      id: "tokens",
      title: "Semantic tokens",
      text: "Colour, type and spacing, in light and dark",
      href: "/foundations",
      preview: (
        <div className={styles.row}>
          {TONES.map((tone) => (
            <Badge key={tone} tone={tone} appearance="tint">
              {tone}
            </Badge>
          ))}
        </div>
      ),
    },
  ];

  return (
    <section className={styles.section} aria-labelledby="free-title">
      <div className={styles.head}>
        <h2 id="free-title" className={styles.title}>
          Everything here is free
        </h2>
        <p className={styles.sub}>Every level, MIT licensed, no account. Each one is a React component with a JSON contract.</p>
      </div>

      <ul className={styles.tiles}>
        {tiles.map((tile) => (
          <li key={tile.id} className={styles.tile}>
            <div className={styles.tilePreview} inert>
              {tile.preview}
            </div>
            <div className={styles.tileHead}>
              <h3 className={styles.tileTitle}>
                <Link href={tile.href} linkAs={NextLink}>
                  {tile.title}
                </Link>
              </h3>
            </div>
            <p className={styles.tileText}>{tile.text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
