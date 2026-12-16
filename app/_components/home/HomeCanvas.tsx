"use client";

import { useEffect, useRef } from "react";
import { MousePointer2 } from "lucide-react";
import { Badge, Input } from "agentic-ds-kit";
import { ScaledFrame } from "../PatternPreview";
import { useHomeMode } from "./HomeTheme";
import styles from "./Home.module.css";

/**
 * The hero canvas: three agents (Claude Code, Cursor and Codex) share one canvas and build the
 * kit's Agent chat workspace screen: the app's card first, then its areas (the rail, the header,
 * the chat list, the thread, the case panel) with all three agents working at once. It plays
 * once: the outlines fade, the agents step back and the finished app stays.
 *
 * - It opens like pen.dev: a kit Input in the middle of the canvas types the prompt and its joined
 *   Create button is pressed, then it glides up to the top and the agents start. Without motion
 *   the prompt shows whole at the top.
 * - Claude Code's cursor clicks Create; the prompt glides up and the app's empty card is drawn
 *   first, then its areas one by one.
 * - The screen is the real kit screen in the docs' own frame (inert, same origin). Each area is
 *   hidden until its agent's cursor has gone round its edge like a marker, drawing a thin outline
 *   in a soft shade of the agent's colour. Then the area's own parts stack in one after another,
 *   top to bottom. No placeholders: an area not built yet is simply not there.
 * - When the thread is built, Codex types its reply out while the case panel is drawn.
 * - Landing page only. The kit has no cursor or presence component, so the cursor here is a Lucide
 *   pointer with a kit Badge for its name (Boris chose a landing-only cursor over a new kit piece).
 * - Without JS, or with prefers-reduced-motion: reduce, nothing is hidden: the finished screen
 *   shows with the three cursors parked on it.
 * - Only transform and opacity move (and the reply's text). It pauses while the canvas is off
 *   screen and is rebuilt when the canvas changes size or the frame loads.
 */

type Agent = { id: string; name: string; tone: "warning" | "neutral" | "info"; park: { x: string; y: string } };

const AGENTS: Agent[] = [
  { id: "claude", name: "Claude Code", tone: "warning", park: { x: "80%", y: "34%" } },
  { id: "cursor", name: "Cursor", tone: "neutral", park: { x: "14%", y: "48%" } },
  { id: "codex", name: "Codex", tone: "info", park: { x: "48%", y: "62%" } },
];

type Region = {
  agent: string;
  label: string;
  x: string;
  y: string;
  w: string;
  h: string;
  /** The area's element inside the framed screen. */
  find: (doc: Document) => Element | null | undefined;
  /** Shown whole once drawn, with nothing stacking in (the app's empty card). */
  whole?: boolean;
};

/**
 * The screen's areas as a share of the frame, in build order, with the agent that builds each.
 * Measured from the Agent chat workspace screen's own frames at the desktop size (1440 x 900).
 */
const REGIONS: Region[] = [
  { agent: "claude", label: "App", x: "6.8%", y: "4%", w: "90.7%", h: "92%", find: (doc) => doc.querySelector("main"), whole: true },
  { agent: "cursor", label: "Rail", x: "2.5%", y: "4%", w: "3.5%", h: "92%", find: (doc) => doc.querySelector("aside") },
  { agent: "claude", label: "Header", x: "8.5%", y: "5.4%", w: "87.2%", h: "10.4%", find: (doc) => doc.querySelector("main header") },
  { agent: "cursor", label: "Chats", x: "8.5%", y: "17.1%", w: "17.8%", h: "76.1%", find: (doc) => doc.querySelector("main .layout-workspace")?.children[0] },
  { agent: "codex", label: "Thread", x: "27.4%", y: "17.1%", w: "42.8%", h: "76.1%", find: (doc) => doc.querySelector("main .layout-workspace")?.children[1] },
  { agent: "claude", label: "Case", x: "71.3%", y: "17.1%", w: "24.4%", h: "76.1%", find: (doc) => doc.querySelector("main .layout-workspace")?.children[2] },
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

/** The thread's reply: the longest plain-text paragraph in it, which Codex types out. */
function reply(area: Element): HTMLElement | undefined {
  const plain = [...area.querySelectorAll<HTMLElement>("p")].filter((p) => p.children.length === 0 && (p.textContent ?? "").length > 60);
  return plain.sort((a, b) => (b.textContent ?? "").length - (a.textContent ?? "").length)[0];
}

/** What the prompt box types before the agents start drawing. */
const PROMPT = "Build an overdue invoices screen for the collections agent";

const REDUCE = "(prefers-reduced-motion: reduce)";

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

export function HomeCanvas() {
  const canvasRef = useRef<HTMLDivElement>(null);
  const mode = useHomeMode();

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
        const field = canvas.querySelector<HTMLInputElement>("[data-prompt] input");
        const create = canvas.querySelector<HTMLElement>("[data-prompt] button");
        const prompt = canvas.querySelector<HTMLElement>("[data-prompt]");
        const outlines = gsap.utils.toArray<SVGSVGElement>("[data-outline]", canvas);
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

        const restore = () => {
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

          const doc = frameReady ? canvas.querySelector("iframe")?.contentDocument : undefined;
          const areas = REGIONS.map((region) => {
            const el = doc ? region.find(doc) : undefined;
            // Not instanceof: the frame's elements come from its own window.
            return el && "style" in el ? (el as HTMLElement) : undefined;
          });
          const pieces = areas.map((area, index) => (area && !REGIONS[index].whole ? parts(area) : []));
          const thread = areas[REGIONS.findIndex((region) => region.label === "Thread")];
          const threadReply = thread ? reply(thread) : undefined;
          if (threadReply) typedReply = { el: threadReply, text: threadReply.textContent ?? "" };
          touched = [...areas.filter((area): area is HTMLElement => !!area), ...pieces.flat()];
          if (touched.length) {
            gsap.set(touched, { opacity: 0 });
            window.clearTimeout(fallback);
            showScreen();
          }

          const box = canvas.getBoundingClientRect();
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
            },
          });
          // A blank screen to start: every area and every part hidden.
          timeline.set(touched, { opacity: 0 }, 0);
          AGENTS.forEach((agent, index) => timeline!.set(cursors.get(agent.id)!, rest(agent.id, index), 0));

          // The prompt sits in the middle of the canvas, types itself out and Create is pressed. Then
          // it glides up to its place at the top and the agents start.
          let at = 0.4;
          let middle = 0;
          if (prompt) {
            gsap.set(prompt, { y: 0 });
            const home = prompt.getBoundingClientRect();
            middle = box.top + box.height / 2 - (home.top + home.height / 2);
            timeline.set(prompt, { y: middle }, 0);
          }
          if (field) {
            const typed = { count: 0 };
            const typing = PROMPT.length * 0.045;
            timeline.fromTo(
              typed,
              { count: 0 },
              {
                count: PROMPT.length,
                duration: typing,
                ease: "none",
                onUpdate: () => {
                  field.value = PROMPT.slice(0, Math.round(typed.count));
                },
              },
              at,
            );
            at += typing + appear / 2;
            if (create) {
              // Claude Code's cursor comes over and clicks Create.
              const button = create.getBoundingClientRect();
              const clicker = cursors.get("claude")!;
              const over = at_("claude", button.left + button.width * 0.5, button.top + middle + button.height * 0.55);
              timeline.to(clicker, { ...over, duration: move }, at - move * 0.6);
              at += move * 0.4;
              timeline
                .to(clicker, { scale: 0.9, duration: appear / 4, yoyo: true, repeat: 1, ease: "power1.inOut" }, at)
                .to(create, { scale: 0.96, duration: appear / 4, yoyo: true, repeat: 1, ease: "power1.inOut" }, at);
              at += appear;
            }
            if (prompt) {
              timeline.to(prompt, { y: 0, duration: move, ease: "power3.inOut" }, at);
              at += move * 0.6;
            }
          }

          // The app's card is drawn first; then every agent works at once, each on its own areas
          // in turn.
          const lanes = new Map<string, number>();
          let parallelFrom = at;
          REGIONS.forEach((region, index) => {
            const begin = index === 0 ? at : Math.max(parallelFrom, lanes.get(region.agent) ?? parallelFrom);
            const mark = marks[index];
            const cursor = cursors.get(region.agent)!;
            const r = outlines[index].getBoundingClientRect();
            const id = region.agent;
            // The marker pass: to the top-left corner, then round the area clockwise while its
            // outline draws behind the cursor.
            const corners = [at_(id, r.right, r.top), at_(id, r.right, r.bottom), at_(id, r.left, r.bottom), at_(id, r.left, r.top)];
            const sides = [r.width, r.height, r.width, r.height];
            const perimeter = sides.reduce((sum, side) => sum + side, 0);
            timeline!.to(cursor, { ...at_(id, r.left, r.top), duration: move }, begin);
            let t = begin + move;
            timeline!.set(mark, { opacity: 1 }, t).to(mark, { strokeDashoffset: 0, duration: draw, ease: "none" }, t);
            corners.forEach((corner, side) => {
              const length = (sides[side] / perimeter) * draw;
              timeline!.to(cursor, { ...corner, duration: length, ease: "none" }, t);
              t += length;
            });
            timeline!.to(cursor, { x: `+=${lift * 3}`, y: `+=${lift * 2}`, duration: appear, ease: "power1.out" }, t);

            // Then the area's own parts stack in one after another.
            const area = areas[index];
            const stack = pieces[index];
            if (area) timeline!.set(area, { opacity: 1 }, t);
            if (stack.length) {
              const step = Math.min(appear / 2, (move * 1.5) / stack.length);
              timeline!.fromTo(stack, { opacity: 0, y: -lift }, { opacity: 1, y: 0, duration: appear, ease: "power2.out", stagger: step }, t);
              t += step * stack.length;
            }

            // The thread's reply types itself out while the next area is drawn.
            if (region.label === "Thread" && typedReply) {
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
          timeline.timeScale(1.45);

          // Done: the marks fade, the agents step back to the edges and the finished app stays.
          // It plays once; a rebuild after that (resize, theme) shows the finished state at once.
          const end = at + appear;
          timeline
            .to(marks, { opacity: 0, duration: appear * 1.5, ease: "power1.inOut" }, end)
            .add(
              AGENTS.map((agent, index) => gsap.to(cursors.get(agent.id)!, { ...rest(agent.id, index), duration: move })),
              end,
            );
          // The prompt's glow stops once the app is built.
          timeline.call(() => canvas.setAttribute("data-built", ""), undefined, end);
          if (played) timeline.progress(1);
          else canvas.removeAttribute("data-built");
        };

        build();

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
          }, 1000);
        };
        // The frame may have loaded before this listener: settle it now in that case.
        const frame = canvas.querySelector("iframe");
        if (frame?.contentDocument?.readyState === "complete" && frame.contentWindow?.location.href !== "about:blank") {
          frameLoaded({ target: frame } as unknown as Event);
        }
        canvas.addEventListener("load", frameLoaded, true);

        const resize = new ResizeObserver(() => build());
        resize.observe(canvas);
        const visible = new IntersectionObserver(([entry]) => {
          if (entry.isIntersecting) timeline?.play();
          else timeline?.pause();
        });
        visible.observe(canvas);

        cleanup = () => {
          window.clearTimeout(settle);
          window.clearTimeout(fallback);
          canvas.removeAttribute("data-built");
          if (screen) gsap.set(screen, { clearProps: "opacity" });
          canvas.removeEventListener("load", frameLoaded, true);
          resize.disconnect();
          visible.disconnect();
          timeline?.kill();
          restore();
          gsap.set([...cursors.values(), ...marks], { clearProps: "transform,opacity,strokeDashoffset" });
          if (create) gsap.set(create, { clearProps: "transform" });
          if (prompt) gsap.set(prompt, { clearProps: "transform" });
          if (field) field.value = PROMPT;
        };
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, []);

  return (
    <div ref={canvasRef} className={styles.canvas} role="img" aria-label="Claude Code, Cursor and Codex building the Agent chat workspace screen from kit parts">
      <div className={styles.canvasPrompt} data-prompt inert>
        <Input
          id="home-canvas-prompt"
          size="lg"
          defaultValue={PROMPT}
          ariaLabel="Prompt"
          action={{ label: "Create", onClick: () => undefined }}
        />
        <span className={styles.canvasGlow} aria-hidden="true" />
        <span className={styles.canvasBeam} aria-hidden="true" />
      </div>
      <div className={styles.canvasScreen} data-screen inert>
        <ScaledFrame src={`/frame/screens/agent-chat-workspace?mode=${mode}`} title="Agent chat workspace screen" interactive={false} className={styles.canvasFrame} />
        {REGIONS.map((region) => (
          <svg
            key={`${region.label}-mark`}
            data-outline
            data-tone={AGENTS.find((agent) => agent.id === region.agent)!.tone}
            className={styles.canvasMark}
            // A little outside the area, so the line never touches its content.
            style={{
              insetInlineStart: `calc(${region.x} - var(--space-1))`,
              insetBlockStart: `calc(${region.y} - var(--space-1))`,
              inlineSize: `calc(${region.w} + var(--space-2))`,
              blockSize: `calc(${region.h} + var(--space-2))`,
            }}
            aria-hidden="true"
          >
            <rect x="0" y="0" width="100%" height="100%" pathLength={1} />
          </svg>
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
  );
}
