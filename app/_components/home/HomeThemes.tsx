"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Button, PlanReview } from "agentic-ds-kit";
import type { AgentPlanStep } from "agentic-ds-kit";
import { PRESETS, presetState, type PresetId } from "@/lib/theme-playground";
import { ThemeScope } from "../ThemeScope";
import { useHomeMode } from "./HomeTheme";
import home from "./Home.module.css";
import styles from "./HomeThemes.module.css";

type Preset = Exclude<PresetId, "custom">;

/** The kit presets the picker offers, each with its brand colour for its swatch. */
const THEMES: { id: Preset; label: string; brand: string }[] = (["nistha", "ink", "teal"] as const).map((id) => {
  const preset = PRESETS.find((item) => item.id === id);
  return { id, label: preset?.label ?? id, brand: preset?.brand ?? "" };
});

const STEPS: AgentPlanStep[] = [
  { id: "find", label: "Find invoices past 30 days", tool: "search_invoices", target: "Ledger" },
  { id: "draft", label: "Draft three reminder emails", tool: "email.draft", target: "Acme, Northwind, Corvid" },
  { id: "send", label: "Send after your OK", tool: "email.send", target: "3 recipients", needsApproval: true },
];

const CHANGES = [
  { id: "overdue", label: "Overdue", before: "$48.9k", after: "$12.4k", delta: "-$36.5k", direction: "down" as const, sentiment: "good" as const },
  { id: "invoices", label: "Open invoices", before: "14", after: "11", delta: "-3", direction: "down" as const, sentiment: "good" as const },
  { id: "emails", label: "Emails sent", before: "0", after: "3", delta: "+3", direction: "up" as const },
];

/**
 * The demo the block plays on its own: the dial moves through its stops, the plan is approved, then it
 * starts over in the next preset. One beat every BEAT_MS.
 */
const SCRIPT = ["ask", "risk", "tell", "risk", "approve", "hold"] as const;
const BEAT_MS = 1600;

type Decision = "pending" | "approved" | "changes-requested" | "rejected";

/** The time now as "14:02", for the outcome line. */
const now = () => new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

/**
 * Themes: one kit block, PlanReview, in the picked preset, in the page's light or dark mode (useHomeMode:
 * the system setting or the nav's switch). The swatches under it are a landing-only radio group (native
 * radios, the same swatches as the audience section); picking one
 * restyles the whole block, since it holds no colours of its own. The block is live: the reader can
 * move the autonomy dial, edit the steps and decide; Start over puts it back as it was. Until the reader
 * acts, it plays SCRIPT on a loop: paused while the pointer or focus is inside or the section is off screen, stopped for good at the
 * reader's first click or key in it, and off under reduced motion.
 */
export function HomeThemes() {
  const mode = useHomeMode();
  const [picked, setPicked] = useState<Preset>("nistha");
  const [steps, setSteps] = useState(STEPS);
  const [decision, setDecision] = useState<Decision>("pending");
  const [note, setNote] = useState<string>();
  // Bumped by Start over, so the block remounts with its first autonomy and no open note.
  const [run, setRun] = useState(0);
  const [autonomy, setAutonomy] = useState("ask");
  // The demo: on until the reader takes over; held while they hover or focus the block.
  const [demo, setDemo] = useState(true);
  const held = useRef(false);
  // Off screen the demo waits, so the reader finds it where it was.
  const section = useRef<HTMLElement>(null);
  const shown = useRef(false);

  const decide = (next: Decision) => {
    setDecision(next);
    setNote(`by you · ${now()}`);
  };
  const startOver = () => {
    setSteps(STEPS);
    setDecision("pending");
    setNote(undefined);
    setAutonomy("ask");
    setRun((current) => current + 1);
  };

  useEffect(() => {
    if (!demo || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const node = section.current;
    const observer = new IntersectionObserver(([entry]) => {
      shown.current = entry.isIntersecting;
    });
    if (node) observer.observe(node);
    let beat = 0;
    const id = window.setInterval(() => {
      if (held.current || !shown.current || document.visibilityState !== "visible") return;
      beat = (beat + 1) % (SCRIPT.length + 1);
      if (beat === SCRIPT.length) {
        // Start over in the next preset.
        setSteps(STEPS);
        setDecision("pending");
        setNote(undefined);
        setAutonomy("ask");
        setRun((current) => current + 1);
        setPicked((current) => THEMES[(THEMES.findIndex((theme) => theme.id === current) + 1) % THEMES.length].id);
        beat = -1;
        return;
      }
      const move = SCRIPT[beat];
      if (move === "approve") decide("approved");
      else if (move !== "hold") setAutonomy(move);
    }, BEAT_MS);
    return () => {
      window.clearInterval(id);
      observer.disconnect();
    };
  }, [demo]);

  const takeOver = () => setDemo(false);

  return (
    <section ref={section} className={home.section} aria-labelledby="themes-title">
      <div className={`${home.head} ${home.headCentred}`}>
        <h2 id="themes-title" className={`${home.title} ${home.titleH3}`}>
          One token set, any brand
        </h2>
        <p className={home.sub}>
          Components hold no colours, so one token set restyles all of them. Pick a preset or bring your own brand colour.
        </p>
      </div>

      <ThemeScope theme={presetState(picked, mode)} className={styles.stage}>
        <div
          className={styles.block}
          onPointerEnter={() => (held.current = true)}
          onPointerLeave={() => (held.current = false)}
          onFocus={() => (held.current = true)}
          onBlur={() => (held.current = false)}
          onPointerDown={takeOver}
          onKeyDown={takeOver}
        >
          <PlanReview
            key={run}
            showHeading={false}
            agent="Billing agent"
            target="Accounts receivable"
            planTitle="Chase overdue invoices"
            steps={steps}
            onStepsChange={setSteps}
            changes={CHANGES}
            changesPeriod="Expected after the run"
            autonomy={autonomy}
            onAutonomyChange={setAutonomy}
            decision={decision}
            decisionNote={note}
            onApprove={() => decide("approved")}
            onRequestChanges={() => decide("changes-requested")}
            onReject={() => decide("rejected")}
          />
        </div>
        {decision !== "pending" ? (
          <Button size="sm" appearance="outline" mode="neutral" onClick={startOver}>
            Start over
          </Button>
        ) : null}
      </ThemeScope>

      <div className={styles.picker}>
        <div className={home.swatches} role="radiogroup" aria-label="Theme">
          {THEMES.map((theme) => (
            <label key={theme.id} className={home.swatch} style={{ "--swatch": theme.brand } as CSSProperties}>
              <input
                type="radio"
                name="themes-preset"
                value={theme.id}
                checked={picked === theme.id}
                onChange={() => {
                  takeOver();
                  setPicked(theme.id);
                }}
                aria-label={theme.label}
              />
            </label>
          ))}
        </div>
      </div>
    </section>
  );
}
