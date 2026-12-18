"use client";

import { useState, type ReactNode } from "react";
import { AgentPlan, ApprovalCard, ContextWindow, InsightCard, RunCost, Tabs, ToolCallCard } from "agentic-ds-kit";
import type { AgentPlanStep } from "agentic-ds-kit";
import type { LibraryCard } from "@/lib/home-library";
import { ScaledFrame } from "../PatternPreview";
import { ScreenCard } from "../ScreenCard";
import { useHomeMode } from "./HomeTheme";
import { useLoopStep } from "./useLoopStep";
import playground from "../../playground.module.css";
import styles from "./Home.module.css";

const PLAN: AgentPlanStep[] = [
  { id: "match", label: "Match payouts to invoices", tool: "search_files", target: "12 payouts" },
  { id: "draft", label: "Draft three reminder emails", tool: "email.draft", target: "Acme, Northwind, Corvid", needsApproval: true },
  { id: "send", label: "Send after your OK", tool: "email.send", target: "3 recipients", needsApproval: true },
];

/** How many beats the components' shared story has, and how long each lasts. */
const BEATS = 7;
const BEAT_MS = 1600;

type ToolStatus = "running" | "done";
const callStatus = (beat: number, doneAt: number): ToolStatus => (beat >= doneAt ? "done" : "running");

/**
 * The components tab: a few organisms of an agent app, each live on its card and all playing one
 * story on a loop. The plan moves from matching payouts to drafting to sending, the tools finish one
 * by one, the run spends and the context fills, and the approval is granted, then it starts again.
 */
function components(beat: number): { id: string; title: string; description: string; part: ReactNode }[] {
  const stepId = beat < 2 ? "match" : beat < 4 ? "draft" : "send";
  const finished = beat === BEATS - 1;
  const approved = beat >= 4;
  return [
    {
      id: "agentplan",
      title: "Agent plan",
      description: "The steps an agent will take, which one runs now and which wait for your OK.",
      part: (
        <AgentPlan
          title="Chase overdue invoices"
          status={finished ? "complete" : "running"}
          currentStepId={finished ? undefined : stepId}
          steps={PLAN}
          footerNote={`${Math.min(beat + 1, 3)} of 3, ${12 + beat * 6}s`}
        />
      ),
    },
    {
      id: "approvalcard",
      title: "Approval card",
      description: "The agent asks before it acts, with the risk and the exact command.",
      part: (
        <ApprovalCard
          title="Send three reminder emails?"
          risk="medium"
          status={approved ? "approved" : "pending"}
          resolvedBy="you"
          resolvedAt="just now"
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
            { id: "search", name: "search_files", summary: "12 payouts", status: callStatus(beat, 1), duration: beat >= 1 ? "0.4s" : undefined },
            ...(beat >= 1
              ? [{ id: "match", name: "ledger.match", summary: "12 of 12 matched", status: callStatus(beat, 3), duration: beat >= 3 ? "1.2s" : undefined }]
              : []),
            ...(beat >= 3
              ? [{ id: "draft", name: "email.draft", summary: "3 reminders", status: callStatus(beat, 5), duration: beat >= 5 ? "2.1s" : undefined }]
              : []),
          ]}
        />
      ),
    },
    {
      id: "runcost",
      title: "Run cost",
      description: "What one run has spent against its cap, with the point where it pauses.",
      part: <RunCost spent={Math.round((1.6 + beat * 1.1) * 10) / 10} cap={10} unit="credits" pauseAt={80} status={finished ? "done" : "running"} />,
    },
    {
      id: "contextwindow",
      title: "Context window",
      description: "How full the prompt is and what takes the space.",
      part: (
        <ContextWindow
          label="Context"
          used={12_000 + 51_400 + 9_000 + beat * 3_000}
          limit={128_000}
          segments={[
            { id: "system", label: "System", tokens: 12_000 },
            { id: "files", label: "Files", tokens: 51_400 },
            { id: "chat", label: "Chat", tokens: 9_000 + beat * 3_000 },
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
}

/**
 * The library, by kind: Components, Blocks, Screens and Patterns as kit line
 * tabs, a row that stays at the top of the screen while the cards scroll under it. Each card is the docs' own card:
 * the live part, its name and one line, and the docs page behind it; a pattern adds its add command.
 */
export function HomeLibrary({
  blocks,
  screens,
  patterns,
}: {
  blocks: LibraryCard[];
  screens: LibraryCard[];
  patterns: LibraryCard[];
}) {
  const mode = useHomeMode();
  // Only the open tab renders its cards, so the other kinds' page previews never load unseen.
  const [tab, setTab] = useState("components");
  // The components' shared story; reduced motion holds it on the draft step.
  const beat = useLoopStep(BEATS, BEAT_MS, 2);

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
      <h2 id="library-title" className={styles.visuallyHidden}>
        The library by kind
      </h2>

      <Tabs
        className={styles.library}
        ariaLabel="Kind of part"
        value={tab}
        onChange={setTab}
        items={[
          {
            id: "components",
            label: "Components",
                        content: (
              <Grid>
                {components(beat).map((item) => (
                  <ScreenCard
                    key={item.id}
                    headingLevel={3}
                    title={item.title}
                    description={item.description}
                    href={`/components/${item.id}`}
                    thumb={
                      <div className={styles.libraryStage}>
                        {/* A moving picture of the part: out of the tab order and the reading order, so its
                            ticking figures and headings stay out of the outline and are not announced. */}
                        <div className={styles.libraryPart} inert aria-hidden="true">
                          {item.part}
                        </div>
                      </div>
                    }
                  />
                ))}
              </Grid>
            ),
          },
          { id: "blocks", label: "Blocks", content: tab === "blocks" ? frameCards(blocks) : null },
          { id: "screens", label: "Screens", content: tab === "screens" ? frameCards(screens) : null },
          { id: "patterns", label: "Patterns", content: tab === "patterns" ? frameCards(patterns) : null },
        ]}
      />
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
