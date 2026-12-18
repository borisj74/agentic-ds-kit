"use client";

import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { AgentPlan, ApprovalCard, Button, ContextWindow, InsightCard, RunCost, Tabs, ToolCallCard } from "agentic-ds-kit";
import type { AgentPlanStep } from "agentic-ds-kit";
import type { HomeCounts } from "@/lib/home-counts";
import type { LibraryCard } from "@/lib/home-library";
import { ScaledFrame } from "../PatternPreview";
import { ScreenCard } from "../ScreenCard";
import { useHomeMode } from "./HomeTheme";
import playground from "../../playground.module.css";
import styles from "./Home.module.css";

const PLAN: AgentPlanStep[] = [
  { id: "match", label: "Match payouts to invoices", tool: "search_files", target: "12 payouts" },
  { id: "draft", label: "Draft three reminder emails", tool: "email.draft", target: "Acme, Northwind, Corvid", needsApproval: true },
  { id: "send", label: "Send after your OK", tool: "email.send", target: "3 recipients", needsApproval: true },
];

/** The components tab: a few organisms of an agent app, each live on its card. */
const COMPONENTS: { id: string; title: string; description: string; part: ReactNode }[] = [
  {
    id: "agentplan",
    title: "Agent plan",
    description: "The steps an agent will take, which one runs now and which wait for your OK.",
    part: <AgentPlan title="Chase overdue invoices" status="running" currentStepId="draft" steps={PLAN} footerNote="1 of 3, 38s" />,
  },
  {
    id: "approvalcard",
    title: "Approval card",
    description: "The agent asks before it acts, with the risk and the exact command.",
    part: (
      <ApprovalCard
        title="Send three reminder emails?"
        risk="medium"
        action={{ kind: "command", command: "email.send --to acme,northwind,corvid" }}
        approveAppearance="outline"
      />
    ),
  },
  {
    id: "toolcallcard",
    title: "Tool call card",
    description: "Each tool an agent ran, with its status and how long it took.",
    part: (
      <ToolCallCard
        defaultExpanded
        calls={[
          { id: "search", name: "search_files", summary: "12 payouts", status: "done", duration: "0.4s" },
          { id: "match", name: "ledger.match", summary: "12 of 12 matched", status: "done", duration: "1.2s" },
          { id: "draft", name: "email.draft", summary: "3 reminders", status: "running" },
        ]}
      />
    ),
  },
  {
    id: "runcost",
    title: "Run cost",
    description: "What one run has spent against its cap, with the point where it pauses.",
    part: <RunCost spent={6.4} cap={10} unit="credits" pauseAt={80} status="running" />,
  },
  {
    id: "contextwindow",
    title: "Context window",
    description: "How full the prompt is and what takes the space.",
    part: (
      <ContextWindow
        label="Context"
        used={88_400}
        limit={128_000}
        segments={[
          { id: "system", label: "System", tokens: 12_000 },
          { id: "files", label: "Files", tokens: 51_400 },
          { id: "chat", label: "Chat", tokens: 25_000 },
        ]}
      />
    ),
  },
  {
    id: "insightcard",
    title: "Insight card",
    description: "One finding the agent recommends acting on, with where it came from.",
    part: (
      <InsightCard
        tone="opportunity"
        title="Three invoices to chase"
        description="Acme, Northwind and Corvid are past 30 days, $48.9k in all."
        source="From last 7 days"
      />
    ),
  },
];

/**
 * The library, by kind: Components, Blocks, Screens and Patterns with their counts as kit line
 * tabs, a row that stays at the top of the screen while the cards scroll under it. Each card is the docs' own card:
 * the live part, its name and one line, and the docs page behind it; a pattern adds its add command.
 * One way into the whole library sits under the cards.
 */
export function HomeLibrary({
  counts,
  blocks,
  screens,
  patterns,
}: {
  counts: HomeCounts;
  blocks: LibraryCard[];
  screens: LibraryCard[];
  patterns: LibraryCard[];
}) {
  const mode = useHomeMode();
  const router = useRouter();
  // Only the open tab renders its cards, so the other kinds' page previews never load unseen.
  const [tab, setTab] = useState("components");

  const frameCards = (cards: LibraryCard[]) => (
    <Grid>
      {cards.map((card) => (
        <ScreenCard
          key={card.id}
          headingLevel={3}
          title={card.title}
          description={card.description}
          href={card.href}
          copyText={card.copy}
          tag={card.tag}
          thumb={
            <ScaledFrame
              src={`${card.frame}${card.frame.includes("?") ? "&" : "?"}mode=${mode}`}
              title={card.title}
              interactive={false}
              crop={0.5}
              deferUntilVisible
            />
          }
        />
      ))}
    </Grid>
  );

  return (
    <section className={`${styles.section} ${styles.sectionTight}`} aria-labelledby="library-title">
      <div className={`${styles.head} ${styles.headCentred}`}>
        <h2 id="library-title" className={`${styles.title} ${styles.titleH3}`}>
          From atoms to screens
        </h2>
        <p className={styles.sub}>Pick a kind, open any card for its docs, and take it into your app</p>
      </div>

      <Tabs
        className={styles.library}
        ariaLabel="Kind of part"
        value={tab}
        onChange={setTab}
        items={[
          {
            id: "components",
            label: "Components",
            count: counts.components,
            content: (
              <Grid>
                {COMPONENTS.map((item) => (
                  <ScreenCard
                    key={item.id}
                    headingLevel={3}
                    title={item.title}
                    description={item.description}
                    href={`/components/${item.id}`}
                    thumb={
                      <div className={styles.libraryStage}>
                        <div className={styles.libraryPart}>{item.part}</div>
                      </div>
                    }
                  />
                ))}
              </Grid>
            ),
          },
          { id: "blocks", label: "Blocks", count: counts.blocks, content: tab === "blocks" ? frameCards(blocks) : null },
          { id: "screens", label: "Screens", count: counts.screens, content: tab === "screens" ? frameCards(screens) : null },
          { id: "patterns", label: "Patterns", count: counts.patterns, content: tab === "patterns" ? frameCards(patterns) : null },
        ]}
      />

      <div className={styles.libraryMore}>
        <Button appearance="outline" mode="neutral" iconEnd="ArrowRight" onClick={() => router.push("/components")}>
          Browse the library
        </Button>
      </div>
    </section>
  );
}

/** The docs' card grid: two cards a row once there is room, three on wide screens. */
function Grid({ children }: { children: ReactNode }) {
  return (
    <div className={playground.screenList}>
      <div className={`${playground.screenGrid} ${styles.libraryGrid}`}>{children}</div>
    </div>
  );
}
