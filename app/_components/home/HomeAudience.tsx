"use client";

import NextLink from "next/link";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { MousePointer2 } from "lucide-react";
import { Badge, ChatComposer, CodeSnippet, Link, Scorecard, SegmentedControl, Tabs } from "agentic-ds-kit";
import { AUDIENCES, LENS_CODE, LENS_PROMPT, type AudienceId } from "@/lib/home.sample";
import review from "@/lib/home-review.sample.json";
import { PRESETS, type PresetId, type ThemeMode } from "@/lib/theme-playground";
import { HomeCanvas } from "./HomeCanvas";
import { useHomeMode } from "./HomeTheme";
import styles from "./Home.module.css";

type Preset = Exclude<PresetId, "custom">;

/** Kit theme presets the designer lens repaints the screen with, each shown as its brand colour. */
const THEMES: { value: Preset; label: string; brand: string }[] = (["nistha", "ink", "teal"] as const).map((id) => {
  const preset = PRESETS.find((item) => item.id === id);
  return { value: id, label: preset?.label ?? id, brand: preset?.brand ?? "" };
});

const MODES: { value: ThemeMode; label: string; icon: "Sun" | "Moon" }[] = [
  { value: "light", label: "Light", icon: "Sun" },
  { value: "dark", label: "Dark", icon: "Moon" },
];

/** After the designer build: the screen tries each theme, then comes back to Nistha. */
const TOUR: Preset[] = ["ink", "teal", "nistha"];
const TOUR_STEP = 1100;

/** Product managers: the prompt types into the composer, a cursor sends it, the composer clears. */
const TYPE_STEP = 22;
const TYPE_TIME = LENS_PROMPT.length * TYPE_STEP;
const AIM_TIME = 800;
const PRESS_TIME = 240;
const CLEAR_TIME = 500;
/** Seconds the product manager build waits: typing, aiming at Send, the press and the clear. */
const PM_DELAY = (TYPE_TIME + AIM_TIME + PRESS_TIME + CLEAR_TIME) / 1000;

type Send = "typing" | "aiming" | "pressed" | "sent";

const REDUCE = "(prefers-reduced-motion: reduce)";

/**
 * Who it's for: one screen, three lenses. The agents' build of the Agent chat workspace screen
 * plays here, and each role tab plays it again a little differently. Designers: the build, then
 * the screen repaints through the kit themes (posted to the frame, no reload) and the swatches and
 * light or dark switch stay theirs. Engineers: each area's kit component name lands with it, then
 * the code and its review score. Product managers: the prompt types into a kit ChatComposer in the
 * middle, a cursor presses Send, the composer clears and the screen builds in answer.
 *
 * The swatches are a landing-only radio group (native radios, so arrow keys work): the kit has
 * preset swatches only inside ColorPicker.
 */
export function HomeAudience() {
  const pageMode = useHomeMode();
  const [role, setRole] = useState<AudienceId>("designers");
  const [preset, setPreset] = useState<Preset>("nistha");
  const [mode, setMode] = useState<ThemeMode | null>(null);
  const [built, setBuilt] = useState(false);
  const [typed, setTyped] = useState(0);
  const [send, setSend] = useState<Send>("typing");
  const stageRef = useRef<HTMLDivElement>(null);
  const askRef = useRef<HTMLDivElement>(null);
  const [aim, setAim] = useState<CSSProperties>({});
  const tour = useRef<number[]>([]);

  const shownPreset: Preset = role === "designers" ? preset : "nistha";
  const shownMode: ThemeMode = role === "designers" ? (mode ?? pageMode) : pageMode;

  const stopTour = () => {
    tour.current.forEach((id) => window.clearTimeout(id));
    tour.current = [];
  };

  const pickRole = (next: AudienceId) => {
    stopTour();
    // With reduced motion nothing plays, so the finished state (and its card) shows at once.
    const still = window.matchMedia(REDUCE).matches;
    setBuilt(still);
    setTyped(still ? LENS_PROMPT.length : 0);
    setSend(still ? "sent" : "typing");
    setPreset("nistha");
    setRole(next);
  };

  // Product managers: the prompt types out, the cursor aims at Send and presses it, the composer
  // clears. HomeCanvas waits PM_DELAY before it builds.
  useEffect(() => {
    if (role !== "pms" || window.matchMedia(REDUCE).matches) return;
    const timer = window.setInterval(() => {
      setTyped((count) => {
        if (count >= LENS_PROMPT.length) window.clearInterval(timer);
        return Math.min(LENS_PROMPT.length, count + 1);
      });
    }, TYPE_STEP);
    const steps = [
      window.setTimeout(() => {
        // Where Send sits, from the composer's corner the cursor starts at.
        const box = askRef.current?.getBoundingClientRect();
        const button = askRef.current?.querySelector('[type="submit"]')?.getBoundingClientRect();
        if (box && button) {
          setAim({
            "--aim-x": `${button.left + button.width / 2 - box.right}px`,
            "--aim-y": `${button.top + button.height / 2 - box.bottom}px`,
          } as CSSProperties);
        }
        setSend("aiming");
      }, TYPE_TIME),
      window.setTimeout(() => setSend("pressed"), TYPE_TIME + AIM_TIME),
      window.setTimeout(() => setSend("sent"), TYPE_TIME + AIM_TIME + PRESS_TIME),
    ];
    return () => {
      window.clearInterval(timer);
      steps.forEach((id) => window.clearTimeout(id));
    };
  }, [role]);

  const onDone = useCallback(() => {
    setBuilt(true);
    if (role !== "designers" || window.matchMedia(REDUCE).matches) return;
    stopTour();
    tour.current = TOUR.map((next, index) => window.setTimeout(() => setPreset(next), TOUR_STEP * (index + 1)));
  }, [role]);

  useEffect(() => stopTour, []);

  // Repaint the screen in place. Sent again when its frame (re)loads, and once more after it has
  // had time to hydrate, so the first message is never lost.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const post = () =>
      stage
        .querySelector("iframe")
        ?.contentWindow?.postMessage({ type: "nistha-frame-theme", preset: shownPreset, mode: shownMode }, window.location.origin);
    let late: number | undefined;
    const onLoad = () => {
      post();
      window.clearTimeout(late);
      late = window.setTimeout(post, 800);
    };
    post();
    stage.addEventListener("load", onLoad, true);
    return () => {
      window.clearTimeout(late);
      stage.removeEventListener("load", onLoad, true);
    };
  }, [shownPreset, shownMode]);

  return (
    <section className={`${styles.section} ${styles.audienceSection}`} aria-labelledby="audience-title">
      {/* The heading stays for screen readers and the outline; on screen the tabs follow the hero straight on, so the screen peeks into the first view. */}
      <div className={styles.visuallyHidden}>
        <h2 id="audience-title" className={`${styles.title} ${styles.titleH3}`}>
          One kit for the whole team
        </h2>
      </div>

      <Tabs
        className={styles.audience}
        ariaLabel="Role"
        value={role}
        onChange={(value) => pickRole(value as AudienceId)}
        items={AUDIENCES.map((audience) => ({
          id: audience.id,
          label: audience.label,
          content: (
            <div className={styles.lensText}>
              <h3 className={styles.lensTitle}>{audience.headline}</h3>
              <p className={styles.lensLine}>{audience.line}</p>
              <div className={styles.lensActions}>
                {audience.id === "designers" ? (
                  <>
                    <div className={styles.swatches} role="radiogroup" aria-label="Theme">
                      {THEMES.map((theme) => (
                        <label key={theme.value} className={styles.swatch} style={{ "--swatch": theme.brand } as CSSProperties}>
                          <input
                            type="radio"
                            name="audience-theme"
                            value={theme.value}
                            checked={preset === theme.value}
                            onChange={() => {
                              stopTour();
                              setPreset(theme.value);
                            }}
                            aria-label={theme.label}
                          />
                        </label>
                      ))}
                    </div>
                    <span className={styles.modeSwitch}>
                      <SegmentedControl
                        ariaLabel="Light or dark"
                        size="sm"
                        items={MODES}
                        value={mode ?? pageMode}
                        onChange={(value) => {
                          stopTour();
                          setMode(value === "dark" ? "dark" : "light");
                        }}
                      />
                    </span>
                    <Link href={audience.cta.href} linkAs={NextLink} variant="standalone">
                      {audience.cta.label}
                    </Link>
                  </>
                ) : (
                  <Link href={audience.cta.href} linkAs={NextLink} variant="standalone">
                    {audience.cta.label}
                  </Link>
                )}
              </div>
            </div>
          ),
        }))}
      />

      <div className={styles.lens} data-role={role}>
        <div ref={stageRef} className={styles.lensScreen}>
          <HomeCanvas lens={role} delay={role === "pms" ? PM_DELAY : 0} onDone={onDone} />
        </div>
        {role === "engineers" && built ? (
          <div className={styles.lensCard} key="engineers">
            <Scorecard
              label="Contract fit"
              value={String(review.score.value)}
              hint={`${review.errors} errors, ${review.warnings} warnings from review --score`}
            />
            <CodeSnippet title="app/collections/page.tsx" language="tsx" code={LENS_CODE} wrap />
          </div>
        ) : null}
        {role === "pms" ? (
          <div className={styles.ask} data-send={send} key="pms" style={aim} inert>
            <div ref={askRef} className={styles.askComposer}>
              <ChatComposer value={LENS_PROMPT.slice(0, typed)} onValueChange={() => undefined} />
              <div className={styles.cursor} data-cursor="you" data-tone="success" aria-hidden="true">
                <MousePointer2 className={styles.cursorPointer} aria-hidden="true" />
                <Badge size="sm" appearance="solid" tone="success">
                  You
                </Badge>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
