"use client";

import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";
import { REDUCED_MOTION_QUERY } from "./travel";

interface RowBox {
  top: number;
  left: number;
  width: number;
  height: number;
  el: HTMLElement;
  /** Class list of the row's scope (the role=tree root), so a ghost keeps the row's size styles. */
  scope: string;
}

type Snapshot = Map<string, RowBox>;

export interface FlipOptions {
  /** Attribute on each item that names it across renders, e.g. "data-path". Its first child is the row that moves. */
  keyAttr: string;
  /** Holder for leaving rows: absolutely placed over the container, aria-hidden. */
  ghostLayerRef: RefObject<HTMLElement | null>;
  /** Classes from the shared motion module and the host. */
  classes: {
    /** Arrival (blur-rise) for rows that were not shown before. */
    rise: string;
    /** Exit fade for the ghost of a row that left. */
    exit: string;
    /** Placement of a ghost row (position absolute). */
    ghost: string;
    /** Set on the container for one frame so height glides land at once instead of easing. */
    instant: string;
  };
}

function toMs(value: string) {
  const number = parseFloat(value);
  if (!Number.isFinite(number)) return 0;
  return value.trim().endsWith("ms") ? number : number * 1000;
}

function measure(container: HTMLElement, keyAttr: string): Snapshot {
  const base = container.getBoundingClientRect();
  const snap: Snapshot = new Map();
  container.querySelectorAll<HTMLElement>(`[${keyAttr}]`).forEach((item) => {
    const row = item.firstElementChild as HTMLElement | null;
    const key = item.getAttribute(keyAttr);
    if (!row || !key || row.closest("[inert]")) return;
    const box = row.getBoundingClientRect();
    if (box.height === 0) return;
    const scope = (item.closest('[role="tree"]') as HTMLElement | null)?.className ?? "";
    snap.set(key, {
      top: box.top - base.top,
      left: box.left - base.left,
      width: box.width,
      height: box.height,
      el: row,
      scope,
    });
  });
  return snap;
}

/** A still copy of a row that left: no ids, roles, names or tab stops, out of the accessibility tree. */
function ghostOf(box: RowBox, className: string): HTMLElement {
  const ghost = box.el.cloneNode(true) as HTMLElement;
  for (const el of [ghost, ...ghost.querySelectorAll<HTMLElement>("*")]) {
    el.removeAttribute("id");
    el.removeAttribute("role");
    el.removeAttribute("tabindex");
    el.removeAttribute("aria-label");
    el.removeAttribute("aria-selected");
    el.removeAttribute("aria-expanded");
  }
  ghost.setAttribute("aria-hidden", "true");
  ghost.inert = true;
  ghost.className = `${ghost.className} ${className}`;
  ghost.style.position = "absolute";
  ghost.style.margin = "0";
  ghost.style.top = `${box.top}px`;
  ghost.style.left = `${box.left}px`;
  ghost.style.width = `${box.width}px`;
  ghost.style.height = `${box.height}px`;
  return ghost;
}

/**
 * Rows glide to their new places when `playKey` changes (a filter, a toggle): rows that stay move from
 * where they were, rows that are new blur-rise in, and rows that left fade as ghosts where they were,
 * then the ghosts are removed. Nothing moves on first render, on other re-renders, or under
 * prefers-reduced-motion (no transforms and no ghosts at all). Rows are measured against `containerRef`,
 * so scrolling doesn't skew them.
 */
export function useFlip(
  containerRef: RefObject<HTMLElement | null>,
  playKey: string,
  { keyAttr, ghostLayerRef, classes }: FlipOptions,
) {
  const snapshot = useRef<Snapshot | null>(null);
  const lastKey = useRef(playKey);
  const ghosts = useRef(new Set<HTMLElement>());

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const changed = lastKey.current !== playKey;
    lastKey.current = playKey;
    const reduced =
      typeof window !== "undefined" && window.matchMedia?.(REDUCED_MOTION_QUERY).matches;
    const prev = snapshot.current;
    if (!changed || !prev || reduced) {
      snapshot.current = measure(container, keyAttr);
      return;
    }

    // Folders the change opened or closed land at once, so every row is measured where it ends up.
    container.classList.add(classes.instant);
    const next = measure(container, keyAttr);
    snapshot.current = next;
    const frame = requestAnimationFrame(() => container.classList.remove(classes.instant));

    const moved: HTMLElement[] = [];
    for (const [key, box] of next) {
      const before = prev.get(key);
      if (!before) {
        box.el.classList.add(classes.rise);
        box.el.addEventListener("animationend", () => box.el.classList.remove(classes.rise), { once: true });
        continue;
      }
      const dx = before.left - box.left;
      const dy = before.top - box.top;
      if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) continue;
      box.el.style.transition = "none";
      box.el.style.transform = `translate(${dx}px, ${dy}px)`;
      moved.push(box.el);
    }
    if (moved.length > 0) {
      void container.offsetHeight;
      for (const el of moved) {
        el.style.transition = "transform var(--motion-enter-duration) var(--motion-enter-easing)";
        el.style.transform = "";
        el.addEventListener("transitionend", () => (el.style.transition = ""), { once: true });
      }
    }

    const layer = ghostLayerRef.current;
    if (layer) {
      const exitMs = toMs(getComputedStyle(container).getPropertyValue("--motion-exit-duration")) || 300;
      // Ghosts sit in a holder with the tree's own classes (so `.sm .row` still matches), laid flat
      // over the container: no padding, no flow, no pointer.
      const holders = new Map<string, HTMLElement>();
      const holderFor = (scope: string) => {
        let holder = holders.get(scope);
        if (!holder) {
          holder = document.createElement("div");
          holder.className = scope;
          holder.style.cssText = "position:absolute;inset:0;padding:0;margin:0;pointer-events:none;";
          layer.appendChild(holder);
          ghosts.current.add(holder);
          holders.set(scope, holder);
          const done = holder;
          window.setTimeout(() => {
            done.remove();
            ghosts.current.delete(done);
          }, exitMs + 150);
        }
        return holder;
      };
      for (const [key, box] of prev) {
        if (next.has(key)) continue;
        const ghost = ghostOf(box, `${classes.ghost} ${classes.exit}`);
        holderFor(box.scope).appendChild(ghost);
        ghosts.current.add(ghost);
        const drop = () => {
          ghost.remove();
          ghosts.current.delete(ghost);
        };
        ghost.addEventListener("animationend", drop, { once: true });
        window.setTimeout(drop, exitMs + 100);
      }
    }
    return () => cancelAnimationFrame(frame);
  });

  // Folder glides finish after the commit; measure again so the next change starts from where rows rest.
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const settle = (event: TransitionEvent) => {
      if (event.propertyName !== "grid-template-rows") return;
      snapshot.current = measure(container, keyAttr);
    };
    container.addEventListener("transitionend", settle);
    const live = ghosts.current;
    return () => {
      container.removeEventListener("transitionend", settle);
      for (const ghost of live) ghost.remove();
      live.clear();
    };
  }, [containerRef, keyAttr]);
}
