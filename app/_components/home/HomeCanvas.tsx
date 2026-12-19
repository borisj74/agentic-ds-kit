"use client";

import { useEffect, useRef, useState } from "react";
import { MousePointer2, Pause, Play, RotateCcw } from "lucide-react";
import { Badge, Button } from "agentic-ds-kit";
import { ScaledFrame } from "../PatternPreview";
import { useHomeMode } from "./HomeTheme";
import styles from "./Home.module.css";

/** The three team lenses the audience section plays the build for. */
export type CanvasLens = "designers" | "engineers" | "pms";

/**
 * The build canvas (the audience section): three agents (each a cursor labelled Agent, in its own colour) share one canvas and build the
 * kit's Agent chat workspace screen: the app's card first, then its areas (the rail, the header,
 * the chat list, the thread, the case panel) with all three agents working at once. It plays
 * once: the outlines fade, the agents step back to the edges and the finished app stays, still.
 * A control under the canvas pauses and resumes the build, and replays it once it is done
 * (WCAG 2.2.2: anything that moves for more than five seconds can be paused).
 *
 * - The app's empty card is drawn first, then its areas one by one.
 * - The screen is the real kit screen in the docs' own frame (inert, same origin). Each area is
 *   hidden until its agent's cursor has gone round its edge like a marker, drawing a thin grey
 *   outline right on the area's own border. Each pass starts from a different corner and goes
 *   clockwise or the other way round, so the agents never all move the same way. Then the area's
 *   own parts stack in one after another, top to bottom. No placeholders: an area not built yet is simply not there.
 * - When the chat thread is built, the third agent types its reply out while the case panel is drawn.
 * - Landing page only. The kit has no cursor or presence component, so the cursor here is a Lucide
 *   pointer with a kit Badge for its name (Boris chose a landing-only cursor over a new kit piece).
 * - Without JS, or with prefers-reduced-motion: reduce, nothing is hidden: the finished screen
 *   shows with the three cursors parked on it.
 * - Only transform and opacity move (and the reply's text). It pauses while the canvas is off
 *   screen and is rebuilt when the canvas changes size or the frame loads.
 * - Before an area is built the finished screen shows as a faint ghost (`GHOST`), so the stage is
 *   never an empty box, and the build waits until enough of the canvas is on screen to be seen.
 * - Each team lens plays the build again, slightly differently: engineers see each area's kit
 *   component name pinned on it as it lands; product managers' build waits for their prompt to
 *   type out (`delay`); designers get the plain build, and `onDone` lets the section repaint it.
 */

type Agent = { id: string; name: string; tone: "warning" | "neutral" | "info"; park: { x: string; y: string } };

const AGENTS: Agent[] = [
  { id: "claude", name: "Agent", tone: "warning", park: { x: "80%", y: "34%" } },
  { id: "cursor", name: "Agent", tone: "neutral", park: { x: "14%", y: "48%" } },
  { id: "codex", name: "Agent", tone: "info", park: { x: "48%", y: "62%" } },
];

type Region = {
  agent: string;
  label: string;
  /** The kit component that renders the area, pinned on it in the engineer lens. */
  component: string;
  x: string;
  y: string;
  w: string;
  h: string;
  /** The area's element inside the framed screen. */
  find: (doc: Document) => Element | null | undefined;
  /** Shown whole once drawn, with nothing stacking in (the app's empty card). */
  whole?: boolean;
  /** Its longest paragraph types itself out (the chat thread's reply). */
  types?: boolean;
};

/**
 * The screen's areas as a share of the frame, in build order, with the agent that builds each.
 * Measured from the Agent chat workspace screen's own frames at the desktop size (1440 x 900).
 */
const REGIONS: Region[] = [
  { agent: "claude", label: "App", component: "AgentChatWorkspaceScreen", x: "6.8%", y: "4%", w: "90.7%", h: "92%", find: (doc) => doc.querySelector("main"), whole: true },
  { agent: "cursor", label: "Rail", component: "SideNav", x: "2.5%", y: "4%", w: "3.5%", h: "92%", find: (doc) => doc.querySelector("aside") },
  { agent: "claude", label: "Header", component: "PageHeader", x: "8.5%", y: "5.4%", w: "87.2%", h: "10.4%", find: (doc) => doc.querySelector("main header") },
  { agent: "cursor", label: "Chats", component: "ListView", x: "8.5%", y: "17.1%", w: "17.8%", h: "76.1%", find: (doc) => doc.querySelector("main .layout-workspace")?.children[0] },
  { agent: "codex", label: "Thread", component: "Chat", x: "27.4%", y: "17.1%", w: "42.8%", h: "76.1%", find: (doc) => doc.querySelector("main .layout-workspace")?.children[1], types: true },
  { agent: "claude", label: "Case", component: "Card", x: "71.3%", y: "17.1%", w: "24.4%", h: "76.1%", find: (doc) => doc.querySelector("main .layout-workspace")?.children[2] },
];

function visible(el: Element): el is HTMLElement {
  const rect = el.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0 && el.checkVisibility({ visibilityProperty: true, opacityProperty: true });
}

/**
 * The parts of one area that stack in, top to bottom: its visible blocks, opened up where a block
 * is only a wrapper or a tall list, so rows come in one by one. A collapsed rail's hidden labels and
 * sub-items are left alone.
 */
function parts(area: HTMLElement): HTMLElement[] {
  const edge = area.getBoundingClientRect();
  const found: HTMLElement[] = [];
  const walk = (el: HTMLElement, depth: number) => {
    const kids = [...el.children].filter(visible).filter((kid) => kid.getBoundingClientRect().left < edge.right);
    for (const kid of kids) {
      const inner = [...kid.children].filter(visible);
      const tall = kid.getBoundingClientRect().height > edge.height * 0.2;
      if (depth > 0 && (inner.length === 1 || (tall && inner.length > 1))) walk(kid, depth - 1);
      else found.push(kid);
    }
  };
  walk(area, 4);
  return found.sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top);
}

/** The thread's reply: the longest plain-text paragraph in it, which the third agent types out. */
function reply(area: Element): HTMLElement | undefined {
  const plain = [...area.querySelectorAll<HTMLElement>("p")].filter((p) => p.children.length === 0 && (p.textContent ?? "").length > 60);
  return plain.sort((a, b) => (b.textContent ?? "").length - (a.textContent ?? "").length)[0];
}

/**
 * Where an area's marker pass starts (0 top-left, 1 top-right, 2 bottom-right, 3 bottom-left) and
 * which way it goes round (1 clockwise, -1 the other way), varied by area.
 */
function pass(area: number): { start: number; turn: 1 | -1 } {
  const starts = [0, 2, 1, 3, 2, 0];
  return { start: starts[area % starts.length], turn: area % 2 === 0 ? 1 : -1 };
}

/**
 * An SVG rect's stroke starts at its top-left and runs clockwise. To draw from another corner the
 * rect is turned or mirrored (mirroring also reverses its direction), and the dash offset's sign
 * picks the direction.
 */
function strokeFrom(start: number, turn: 1 | -1): { transform: string; offset: number } {
  const transform = ["none", "scaleX(-1)", "rotate(180deg)", "scaleY(-1)"][start];
  const mirrored = start === 1 || start === 3;
  const clockwise = mirrored ? turn === -1 : turn === 1;
  return { transform, offset: clockwise ? 1 : -1 };
}

const REDUCE = "(prefers-reduced-motion: reduce)";

/**
 * How faintly the finished screen shows before its areas are built, so the stage is never an empty
 * box: the agents build over a ghost of what they are making.
 */
const GHOST = 0.16;

/** The build starts once this much of the canvas is on screen, so it is not half done when seen. */
const START_RATIO = 0.4;

function token(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

/** "500ms" → 0.5. */
function seconds(name: string, fallback: number): number {
  const value = token(name);
  const number = Number.parseFloat(value);
  if (!Number.isFinite(number)) return fallback;
  return value.endsWith("ms") ? number / 1000 : number;
}

const CANVAS_LABEL = "Three agents building the Agent chat workspace screen from kit parts";
/** The engineer lens names each area's kit component on screen, so its label names them too. */
const ENGINEER_LABEL = `${CANVAS_LABEL}: ${REGIONS.map((region) => `${region.component} for the ${region.label.toLowerCase()}`).join(", ")}`;

export function HomeCanvas({
  lens = "designers",
  delay = 0,
  onDone,
}: {
  lens?: CanvasLens;
  /** Seconds the build waits before it starts (the product manager prompt typing out). */
  delay?: number;
  /** Called once a build has played to the end. */
  onDone?: () => void;
}) {
  const canvasRef = useRef<HTMLDivElement>(null);
  const mode = useHomeMode();
  const lensRef = useRef(lens);
  const delayRef = useRef(delay);
  const doneRef = useRef(onDone);
  const replayRef = useRef<(() => void) | undefined>(undefined);
  const holdRef = useRef<((hold: boolean) => void) | undefined>(undefined);
  // The build's state for its control; none until the motion has taken over (no JS, or reduced
  // motion, shows the finished screen with nothing to control).
  const [status, setStatus] = useState<"playing" | "paused" | "done" | undefined>(undefined);

  useEffect(() => {
    doneRef.current = onDone;
  }, [onDone]);

  // A new lens plays the build again from a blank screen.
  useEffect(() => {
    lensRef.current = lens;
    delayRef.current = delay;
    replayRef.current?.();
  }, [lens, delay]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || window.matchMedia(REDUCE).matches) return;

    let cancelled = false;
    let cleanup: (() => void) | undefined;

    import("gsap")
      .then(({ gsap }) => {
        if (cancelled) return;

        // Hide the framed screen until its areas are hidden too, so it never flashes in finished on
        // load. Shown again after a few seconds whatever happens, so it cannot stay blank.
        const screen = canvas.querySelector<HTMLElement>("[data-screen]");
        if (screen) gsap.set(screen, { opacity: 0 });
        const showScreen = () => {
          if (screen) gsap.set(screen, { opacity: 1 });
        };
        const fallback = window.setTimeout(showScreen, 4000);
        const outlines = gsap.utils.toArray<SVGSVGElement>("[data-outline]", canvas);
        const tags = gsap.utils.toArray<HTMLElement>("[data-tag]", canvas);
        const marks = outlines.map((outline) => outline.querySelector("rect")!);
        const cursors = new Map(AGENTS.map((agent) => [agent.id, canvas.querySelector<HTMLElement>(`[data-cursor="${agent.id}"]`)!]));
        const move = seconds("--motion-duration-500", 0.5) * 4;
        const appear = seconds("--motion-duration-300", 0.3) * 4;
        const draw = move * 1.5;
        const lift = Number.parseFloat(token("--space-2")) || 8;

        let timeline: gsap.core.Timeline | undefined;
        // Everything this canvas touched inside the frame, to put back on rebuild and cleanup.
        let touched: HTMLElement[] = [];
        let typedReply: { el: HTMLElement; text: string } | undefined;
        // Set once the frame has loaded and hydrated; until then its DOM is left alone.
        let frameReady = false;
        let played = false;
        let inView = false;

        // Set when the visitor paused the build; scrolling back into view does not resume it then.
        let held = false;

        // The screen's own page ground (the grey round its inset app), cleared so the app sits
        // straight on the landing page.
        let grounds: HTMLElement[] = [];
        const restore = () => {
          for (const el of grounds) {
            el.style.backgroundColor = "";
            el.style.colorScheme = "";
          }
          grounds = [];
          if (touched.length) gsap.set(touched, { clearProps: "transform,opacity" });
          if (typedReply) typedReply.el.textContent = typedReply.text;
          touched = [];
          typedReply = undefined;
        };

        const build = () => {
          timeline?.kill();
          restore();
          gsap.set([...cursors.values()], { x: 0, y: 0 });
          gsap.set(marks, { opacity: 0, strokeDashoffset: 1 });
          gsap.set(tags, { opacity: 0 });
          const lens = lensRef.current;

          const doc = frameReady ? canvas.querySelector("iframe")?.contentDocument : undefined;
          const shell = doc?.querySelector(".layout-shell");
          // The page's own body and root too: a dark screen paints its body dark, and a root whose
          // colour scheme differs from the iframe element's makes the browser draw an opaque backdrop
          // behind the frame. The iframe's own scheme, not the landing root's: the home theme scope
          // sets dark below the root. The screen keeps its own scheme inside its theme scope.
          grounds = [shell, shell?.parentElement, doc?.body, doc?.documentElement].filter((el): el is HTMLElement => !!el && "style" in el);
          const frameEl = canvas.querySelector("iframe");
          const pageScheme = getComputedStyle(frameEl ?? document.documentElement).colorScheme || "normal";
          for (const el of grounds) el.style.backgroundColor = "transparent";
          for (const el of [doc?.body, doc?.documentElement]) if (el) el.style.colorScheme = pageScheme;
          const areas = REGIONS.map((region) => {
            const el = doc ? region.find(doc) : undefined;
            // Not instanceof: the frame's elements come from its own window.
            return el && "style" in el ? (el as HTMLElement) : undefined;
          });
          // Lay each outline exactly on its area's real box and corner, so a line drawn round an area
          // with its own border covers that border instead of doubling it, and neighbouring
          // outlines keep the screen's own gaps between them. Areas with no border of their own
          // (the header) get no outline: they just stack in.
          const bare: boolean[] = [];
          const frame = canvas.querySelector("iframe");
          const screenBox = canvas.querySelector("[data-screen]")?.getBoundingClientRect();
          // The app scrolls inside itself, so an area that runs below it is outlined only as far as
          // the app shows it.
          const clip = areas[0]?.getBoundingClientRect();
          if (frame && screenBox) {
            const frameBox = frame.getBoundingClientRect();
            const scale = frameBox.width / (frame.offsetWidth || frameBox.width);
            areas.forEach((area, index) => {
              const outline = outlines[index];
              if (!area || !outline) return;
              const real = area.getBoundingClientRect();
              const bottom = index > 0 && clip ? Math.min(real.bottom, clip.bottom) : real.bottom;
              const box = { left: real.left, top: real.top, width: real.width, height: Math.max(0, bottom - real.top) };
              const style = area.ownerDocument.defaultView?.getComputedStyle(area);
              const corner = Number.parseFloat(style?.borderTopLeftRadius ?? "") || 0;
              bare[index] = !((Number.parseFloat(style?.borderTopWidth ?? "") || 0) > 0);
              outline.style.insetInlineStart = `${frameBox.left - screenBox.left + box.left * scale}px`;
              outline.style.insetBlockStart = `${frameBox.top - screenBox.top + box.top * scale}px`;
              outline.style.inlineSize = `${box.width * scale}px`;
              outline.style.blockSize = `${box.height * scale}px`;
              marks[index].style.setProperty("rx", corner > 0 ? `${corner * scale}px` : "");
              // The component's name sits on the area's top edge, just inside its corner.
              const tag = tags[index];
              // The whole app's name goes on its top right corner, clear of the rail's and header's.
              if (tag) {
                const whole = REGIONS[index].whole;
                const right = frameBox.left - screenBox.left + (box.left + box.width) * scale;
                tag.style.insetInlineStart = whole ? "auto" : outline.style.insetInlineStart;
                tag.style.insetInlineEnd = whole ? `${screenBox.width - right}px` : "auto";
                tag.style.insetBlockStart = outline.style.insetBlockStart;
                tag.dataset.end = whole ? "true" : "";
              }
            });
          }
          // Only the parts the app shows stack in; the rest, below its fold, just turn on.
          const fold = clip?.bottom ?? Number.POSITIVE_INFINITY;
          const pieces = areas.map((area, index) => (area && !REGIONS[index].whole ? parts(area).filter((part) => part.getBoundingClientRect().top < fold) : []));
          const thread = areas[REGIONS.findIndex((region) => region.types)];
          const threadReply = thread ? reply(thread) : undefined;
          if (threadReply) typedReply = { el: threadReply, text: threadReply.textContent ?? "" };
          touched = [...areas.filter((area): area is HTMLElement => !!area), ...pieces.flat()];
          // The ghost: the app's card and the rail show faintly, and the areas inside the card show
          // through it at full strength (they take the card's faintness). Once the card is built the
          // inner areas turn faint themselves until their own turn.
          const app = areas[0];
          const inner = areas.filter((area, index): area is HTMLElement => index > 0 && !!area && !!app?.contains(area));
          const outer = areas.filter((area): area is HTMLElement => !!area && !inner.includes(area));
          const ghost = (tl: gsap.core.Timeline | typeof gsap, at?: number) => {
            const set = (targets: HTMLElement[], opacity: number) => {
              if (!targets.length) return;
              if (at === undefined) (tl as typeof gsap).set(targets, { opacity });
              else (tl as gsap.core.Timeline).set(targets, { opacity }, at);
            };
            set(outer, GHOST);
            set([...inner, ...pieces.flat()], 1);
          };
          if (touched.length) {
            ghost(gsap);
            window.clearTimeout(fallback);
            showScreen();
          }

          const box = (canvas.querySelector("[data-canvas]") ?? canvas).getBoundingClientRect();
          // Where each cursor's tip sits with no transform; every move is measured from there.
          const base = new Map([...cursors].map(([id, el]) => [id, el.getBoundingClientRect()]));
          const at_ = (id: string, x: number, y: number) => {
            const from = base.get(id)!;
            return { x: x - from.left, y: y - from.top };
          };
          // Off to the canvas edges between rounds, each agent from its own side.
          const rest = (id: string, index: number) =>
            at_(id, [box.right - 160, box.left + 24, box.left + box.width / 2][index], [box.top + 16, box.bottom - 64, box.bottom - 40][index]);

          timeline = gsap.timeline({
            defaults: { ease: "power2.inOut" },
            onComplete: () => {
              played = true;
              setStatus("done");
              doneRef.current?.();
            },
          });
          // A ghost of the finished screen to start: nothing built yet, but nothing empty either.
          ghost(timeline, 0);
          AGENTS.forEach((agent, index) => timeline!.set(cursors.get(agent.id)!, rest(agent.id, index), 0));

          // The product manager build waits for the prompt; the timeline runs 2.2 times faster.
          let at = 0.4 + (lens === "pms" ? delayRef.current * 2.2 : 0);

          // The app's card is drawn first; then every agent works at once, each on its own areas
          // in turn.
          const lanes = new Map<string, number>();
          let parallelFrom = at;
          REGIONS.forEach((region, index) => {
            if (!outlines[index]) return;
            const begin = index === 0 ? at : Math.max(parallelFrom, lanes.get(region.agent) ?? parallelFrom);
            const mark = marks[index];
            const cursor = cursors.get(region.agent)!;
            const r = outlines[index].getBoundingClientRect();
            const id = region.agent;
            // The marker pass: to its starting corner, then round the area one way or the other
            // while its outline draws behind the cursor.
            const { start, turn } = pass(index);
            const points: [number, number][] = [
              [r.left, r.top],
              [r.right, r.top],
              [r.right, r.bottom],
              [r.left, r.bottom],
            ];
            const route = [1, 2, 3, 4].map((step) => points[(start + turn * step + 8) % 4]);
            const perimeter = 2 * (r.width + r.height);
            timeline!.to(cursor, { ...at_(id, ...points[start]), duration: move }, begin);
            let t = begin + move;
            if (!bare[index] && perimeter > 0) {
              const { transform, offset } = strokeFrom(start, turn);
              mark.style.transformBox = "fill-box";
              mark.style.transformOrigin = "center";
              mark.style.transform = transform;
              timeline!.set(mark, { opacity: 1, strokeDashoffset: offset }, t).to(mark, { strokeDashoffset: 0, duration: draw, ease: "none" }, t);
              let from = points[start];
              route.forEach((corner) => {
                const side = from[1] === corner[1] ? r.width : r.height;
                const length = (side / perimeter) * draw;
                timeline!.to(cursor, { ...at_(id, ...corner), duration: length, ease: "none" }, t);
                from = corner;
                t += length;
              });
            }
            // Then it steps in off its corner, towards the area's middle.
            const inX = start === 0 || start === 3 ? 1 : -1;
            const inY = start < 2 ? 1 : -1;
            timeline!.to(cursor, { x: `+=${inX * lift * 3}`, y: `+=${inY * lift * 2}`, duration: appear, ease: "power1.out" }, t);

            // Then the area's own parts stack in one after another.
            const area = areas[index];
            const stack = pieces[index];
            if (area) timeline!.set(area, { opacity: 1 }, t);
            // The card is built: the areas inside it turn faint until their own turn.
            if (index === 0 && inner.length) timeline!.set(inner, { opacity: GHOST }, t);
            // Engineers: the area's kit component name lands with it and stays.
            if (lens === "engineers" && tags[index]) {
              timeline!.fromTo(tags[index], { opacity: 0, y: lift }, { opacity: 1, y: 0, duration: appear, ease: "power2.out" }, t);
            }
            if (stack.length) {
              const step = Math.min(appear / 2, (move * 1.5) / stack.length);
              timeline!.fromTo(stack, { opacity: 0, y: -lift }, { opacity: 1, y: 0, duration: appear, ease: "power2.out", stagger: step }, t);
              t += step * stack.length;
            }

            // The thread's reply types itself out while the next area is drawn.
            if (region.types && typedReply) {
              const { el, text } = typedReply;
              const typed = { count: 0 };
              timeline!
                .call(() => (el.textContent = ""), undefined, begin + move)
                .fromTo(
                  typed,
                  { count: 0 },
                  {
                    count: text.length,
                    duration: text.length * 0.03,
                    ease: "none",
                    onUpdate: () => {
                      el.textContent = text.slice(0, Math.round(typed.count));
                    },
                  },
                  t,
                );
            }
            if (index === 0) parallelFrom = t - appear;
            else lanes.set(region.agent, t);
            at = Math.max(at, t);
          });

          // The whole round runs a little quicker than its parts are timed.
          timeline.timeScale(2.2);

          // Done: the marks fade, the agents step back to the edges and the finished app stays, still.
          // It plays once; a rebuild after that (resize, theme) shows the finished state at once.
          const end = at + appear;
          timeline
            .to(marks, { opacity: 0, duration: appear * 1.5, ease: "power1.inOut" }, end)
            .add(
              AGENTS.map((agent, i) => gsap.to(cursors.get(agent.id)!, { ...rest(agent.id, i), duration: move })),
              end,
            );
          if (played) {
            timeline.progress(1, true);
            setStatus("done");
          } else {
            setStatus(held ? "paused" : "playing");
            if (held || !inView) timeline.pause();
          }
        };

        build();
        replayRef.current = () => {
          played = false;
          held = false;
          build();
        };

        // The frame loads after the canvas, and loads again when the theme changes. Rebuild once it
        // has hydrated: touching its DOM earlier breaks React's hydration, which then replaces it.
        let settle: number | undefined;
        const frameLoaded = (event: Event) => {
          if (!(event.target instanceof HTMLIFrameElement)) return;
          window.clearTimeout(settle);
          frameReady = false;
          settle = window.setTimeout(() => {
            frameReady = true;
            build();
          }, 600);
        };
        // The frame may have loaded before this listener: settle it now in that case.
        const frame = canvas.querySelector("iframe");
        if (frame?.contentDocument?.readyState === "complete" && frame.contentWindow?.location.href !== "about:blank") {
          frameLoaded({ target: frame } as unknown as Event);
        }
        canvas.addEventListener("load", frameLoaded, true);

        const resize = new ResizeObserver(() => build());
        resize.observe(canvas);
        const visible = new IntersectionObserver(
          ([entry]) => {
            // Plays once enough of it shows; pauses only once it has left the screen.
            if (entry.intersectionRatio >= START_RATIO) inView = true;
            else if (!entry.isIntersecting) inView = false;
            else return;
            if (inView && !held) timeline?.play();
            else timeline?.pause();
          },
          { threshold: [0, START_RATIO] },
        );
        visible.observe(canvas);

        holdRef.current = (hold: boolean) => {
          held = hold;
          setStatus(hold ? "paused" : "playing");
          if (hold) timeline?.pause();
          else if (inView) timeline?.play();
        };

        cleanup = () => {
          replayRef.current = undefined;
          holdRef.current = undefined;
          window.clearTimeout(settle);
          window.clearTimeout(fallback);
          if (screen) gsap.set(screen, { clearProps: "opacity" });
          canvas.removeEventListener("load", frameLoaded, true);
          resize.disconnect();
          visible.disconnect();
          timeline?.kill();
          restore();
          gsap.set([...cursors.values(), ...marks, ...tags], { clearProps: "transform,opacity,strokeDashoffset" });
        };
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, []);

  return (
    <div ref={canvasRef} className={styles.canvasStage} data-lens={lens}>
      <div className={styles.canvas} data-canvas role="img" aria-label={lens === "engineers" ? ENGINEER_LABEL : CANVAS_LABEL}>
        <div className={styles.canvasScreen} data-screen inert>
          <ScaledFrame src={`/frame/screens/agent-chat-workspace?mode=${mode}`} title="Agent chat workspace screen" interactive={false} className={styles.canvasFrame} />
          {REGIONS.map((region) => (
            <svg
              key={`${region.label}-mark`}
              data-outline
              className={styles.canvasMark}
              // A first guess from the screen's layout; build() lays it on the area's real box.
              style={{ insetInlineStart: region.x, insetBlockStart: region.y, inlineSize: region.w, blockSize: region.h }}
              aria-hidden="true"
            >
              <rect x="0" y="0" width="100%" height="100%" pathLength={1} />
            </svg>
          ))}
          {REGIONS.map((region) => (
            <span
              key={`${region.label}-tag`}
              data-tag
              className={styles.canvasTag}
              style={{ insetInlineStart: region.x, insetBlockStart: region.y }}
              aria-hidden="true"
            >
              <Badge size="sm" tone="neutral">
                {region.component}
              </Badge>
            </span>
          ))}
        </div>

        {AGENTS.map((agent) => (
          <div
            key={agent.id}
            className={styles.cursor}
            data-cursor={agent.id}
            data-tone={agent.tone}
            style={{ insetInlineStart: agent.park.x, insetBlockStart: agent.park.y }}
            aria-hidden="true"
          >
            <MousePointer2 className={styles.cursorPointer} aria-hidden="true" />
            <Badge size="sm" appearance="solid" tone={agent.tone}>
              {agent.name}
            </Badge>
          </div>
        ))}
      </div>
      {status ? (
        <div className={styles.canvasControl}>
          {status === "done" ? (
            <Button size="sm" appearance="ghost" mode="neutral" iconStart={RotateCcw} onClick={() => replayRef.current?.()}>
              Replay
            </Button>
          ) : (
            <Button
              size="sm"
              appearance="ghost"
              mode="neutral"
              iconStart={status === "paused" ? Play : Pause}
              onClick={() => holdRef.current?.(status !== "paused")}
            >
              {status === "paused" ? "Play" : "Pause"}
            </Button>
          )}
        </div>
      ) : null}
    </div>
  );
}
