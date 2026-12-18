"use client";

import { useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { ChevronsLeftRight } from "lucide-react";
import { Avatar, Badge, Button, Card, Switch, Tag } from "agentic-ds-kit";
import { presetState } from "@/lib/theme-playground";
import { ThemeScope } from "../ThemeScope";
import styles from "./Home.module.css";
import css from "./HomeBento.module.css";

const LIGHT = presetState("nistha", "light");
const DARK = presetState("nistha", "dark");

/** "Rules your agent can read": five boxes, each a title, a line and a preview that runs off its foot. */
export function HomeBento() {
  return (
    <section className={styles.section} aria-labelledby="bento-title">
      <div className={`${styles.head} ${styles.headCentred}`}>
        <h2 id="bento-title" className={`${styles.title} ${styles.titleH3}`}>
          Rules your agent can read
        </h2>
        <p className={styles.sub}>
          Every piece ships with a contract. The agent follows it, review checks it, and the code stays yours to change.
        </p>
      </div>

      <div className={css.bento}>
        <Box
          wide
          title="Contract first, code second"
          line="Before it writes a line, the agent checks the index and picks the biggest piece that fits"
        >
          <AgentPreview />
        </Box>
        <Box title="Three tools over MCP" line="Claude Code, Cursor and Codex ask the kit directly instead of guessing">
          <McpPreview />
        </Box>
        <Box bleed title="Start from a pattern" line="One command copies it into your app. The layout is yours from there.">
          <TerminalPreview />
        </Box>
        <Box title="A check before you ship" line="Flags raw colours, a second primary button and pieces built by hand">
          <ReviewPreview />
        </Box>
        <Box title="One token set, two themes" line="Components hold no colours, so every piece follows the theme" flush>
          <ThemeSplit />
        </Box>
      </div>
    </section>
  );
}

function Box({
  title,
  line,
  wide,
  bleed,
  flush,
  children,
}: {
  title: string;
  line: string;
  wide?: boolean;
  bleed?: boolean;
  flush?: boolean;
  children: ReactNode;
}) {
  const boxClass = [css.box, wide ? css.wide : ""].filter(Boolean).join(" ");
  const stageClass = [css.stage, bleed ? css.stageBleed : "", flush ? css.stageFlush : ""].filter(Boolean).join(" ");
  return (
    <article className={boxClass}>
      <div className={css.boxHead}>
        <h3 className={css.boxTitle}>{title}</h3>
        <p className={css.boxLine}>{line}</p>
      </div>
      <div className={stageClass}>
        {children}
        <div className={css.fade} aria-hidden />
      </div>
    </article>
  );
}

/* Illustration: an agent run in three columns. Plain markup; the chips and tag are kit Tag and Badge. */
function AgentPreview() {
  const steps = [
    { label: "read index.json", meta: "207 entries" },
    { label: "pick CustomerDetail", meta: "screen" },
    { label: "review_ui page.tsx", meta: "0 errors" },
  ];
  const pieces = ["PageHeader", "ScoreCard", "Tabs", "Alert", "Table", "SideNav"];
  return (
    <div className={`${css.frame} ${css.agentFrame}`} aria-hidden inert>
      <div className={css.agentCol}>
        <p className={css.label}>Agent</p>
        <p className={css.bubble}>Build a customer page with open invoices</p>
        <p className={css.muted}>A screen fits. Starting from Customer detail.</p>
      </div>
      <div className={`${css.agentCol} ${css.agentColGrow}`}>
        <div className={css.rowBetween}>
          <p className={css.label}>Run · 3 tools</p>
          <Badge tone="success" size="sm">
            Done
          </Badge>
        </div>
        <ul className={css.steps}>
          {steps.map((step) => (
            <li key={step.label} className={css.step}>
              <span className={css.dot} />
              <span className={css.stepLabel}>{step.label}</span>
              <span className={css.mono}>{step.meta}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className={css.agentResult}>
        <div className={css.agentCol}>
          <div className={css.rowBetween}>
            <p className={css.label}>CustomerDetailScreen</p>
            <span className={css.mono}>20 pieces</span>
          </div>
          <div className={css.chips}>
            {pieces.map((piece) => (
              <Tag key={piece} size="sm">
                {piece}
              </Tag>
            ))}
            <span className={css.mono}>+14</span>
          </div>
        </div>
        <div className={css.reply}>
          <p className={css.muted}>The customer page is ready. It uses the screen as is, with your invoice data passed in.</p>
          <p className={css.link}>Open preview</p>
        </div>
      </div>
    </div>
  );
}

/* Illustration: the MCP server and its three tools. Plain markup with a kit Badge. */
function McpPreview() {
  const tools = [
    { name: "get_component", note: "Props, states, tokens and what not to do" },
    { name: "review_ui", note: "Checks files against the kit rules" },
    { name: "inspect_ui", note: "Lists the kit pieces a running page renders" },
  ];
  return (
    <div className={css.frame} aria-hidden inert>
      <div className={`${css.rowBetween} ${css.listHead}`}>
        <span className={css.monoStrong}>agentic-ds-kit mcp</span>
        <Badge tone="success" size="sm">
          Connected
        </Badge>
      </div>
      <ul className={css.toolList}>
        {tools.map((tool) => (
          <li key={tool.name} className={css.tool}>
            <span className={css.toolName}>{tool.name}</span>
            <span className={css.toolNote}>{tool.note}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* Illustration: one command and what it wrote. Plain markup. */
function TerminalPreview() {
  return (
    <div className={`${css.frame} ${css.terminal}`} aria-hidden inert>
      <p className={css.terminalLabel}>Terminal</p>
      <p className={css.cmd}>
        <span className={css.npx}>npx</span> agentic-ds-kit add run-detail
      </p>
      <p className={css.out}>
        <span className={css.tick}>✓</span> app/runs/[id]/page.tsx
      </p>
      <p className={css.out}>
        <span className={css.tick}>✓</span> imports from agentic-ds-kit
      </p>
    </div>
  );
}

/* Illustration: review output, two errors and a warning. Plain markup. */
function ReviewPreview() {
  const rows = [
    { level: "error", text: "raw hex on line 18" },
    { level: "error", text: "two solid primary buttons" },
    { level: "warn", text: "AgentOverview block fits here" },
  ] as const;
  return (
    <div className={`${css.frame} ${css.terminal}`} aria-hidden inert>
      <p className={css.cmd}>
        <span className={css.npx}>npx</span> agentic-ds-kit review page.tsx
      </p>
      {rows.map((row) => (
        <p key={row.text} className={`${css.finding} ${row.level === "error" ? css.findingError : css.findingWarn}`}>
          <span className={css.findingLevel}>{row.level}</span>
          {row.text}
        </p>
      ))}
    </div>
  );
}

/** The same kit card twice, light under dark; a handle moves where the dark copy starts. */
function ThemeSplit() {
  const [split, setSplit] = useState(50);
  const stageRef = useRef<HTMLDivElement>(null);
  const handleRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  function fromPointer(clientX: number) {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return;
    setSplit(clamp(Math.round(((clientX - rect.left) / rect.width) * 100)));
  }

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return;
    dragging.current = true;
    event.currentTarget.setPointerCapture(event.pointerId);
    fromPointer(event.clientX);
    handleRef.current?.focus({ preventScroll: true });
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    if (dragging.current) fromPointer(event.clientX);
  }

  function onPointerEnd(event: PointerEvent<HTMLDivElement>) {
    dragging.current = false;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const step = event.shiftKey ? 10 : 5;
    const moves: Record<string, (value: number) => number> = {
      ArrowLeft: (value) => value - step,
      ArrowDown: (value) => value - step,
      ArrowRight: (value) => value + step,
      ArrowUp: (value) => value + step,
      PageDown: (value) => value - 25,
      PageUp: (value) => value + 25,
      Home: () => 0,
      End: () => 100,
    };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    setSplit((value) => clamp(move(value)));
  }

  return (
    <div
      ref={stageRef}
      className={css.split}
      style={{ "--split": `${split}%` } as CSSProperties}
      role="group"
      aria-label="One card in the light theme and the dark theme"
    >
      <div className={css.copy} aria-hidden inert>
        <ThemeScope theme={LIGHT} className={css.scope}>
          <ThemeCard />
        </ThemeScope>
      </div>
      <div className={`${css.copy} ${css.copyDark}`} aria-hidden inert>
        <ThemeScope theme={DARK} className={css.scope}>
          <ThemeCard />
        </ThemeScope>
      </div>
      <div
        className={css.hit}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
      />
      <div
        ref={handleRef}
        className={css.handle}
        role="slider"
        tabIndex={0}
        aria-label="Split between light and dark"
        aria-orientation="horizontal"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={split}
        aria-valuetext={`${split}% light, ${100 - split}% dark`}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
      >
        <span className={css.handleLine} />
        <span className={css.knob}>
          <ChevronsLeftRight aria-hidden />
        </span>
      </div>
    </div>
  );
}

/* A kit card that asks to send reminders. Rendered once per theme. */
function ThemeCard() {
  return (
    <Card size="sm">
      <div className={css.themeBody}>
        <div className={css.agentRow}>
          <Avatar name="Billing agent" kind="agent" size="md" />
          <div className={css.agentText}>
            <p className={css.agentName}>Billing agent</p>
            <p className={css.agentNote}>Wants to send 3 reminders</p>
          </div>
          <Switch ariaLabel="Billing agent on" size="sm" defaultChecked />
        </div>
        <div className={css.tagRow}>
          {["Halvorsen", "Kiro Labs", "Nordvik"].map((name) => (
            <Tag key={name} size="sm" selectable defaultSelected>
              {name}
            </Tag>
          ))}
        </div>
        <div className={css.actions}>
          <Button appearance="outline" mode="neutral" size="sm">
            Edit drafts
          </Button>
          <Button appearance="solid" mode="primary" size="sm">
            Approve
          </Button>
        </div>
        <div className={css.sends}>
          <span className={css.agentNote}>Sends</span>
          <span className={css.monoStrong}>Tomorrow, 09:00</span>
        </div>
      </div>
    </Card>
  );
}

function clamp(value: number) {
  return Math.min(100, Math.max(0, value));
}
