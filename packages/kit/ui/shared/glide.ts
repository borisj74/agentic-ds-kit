"use client";

import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";

/*
 * Gliding highlight. One decorative layer (aria-hidden, pointer-events: none) sits as the first
 * child of a positioned container and paints the row or tab fill. It is as big as the container's
 * scroll area and shows only the target's rectangle through clip-path: inset(... round <radius>),
 * so the move is a clip change, never a width, height, top or left change, and the corner radius
 * stays true at every size (a scaled box would stretch it).
 *
 * - It glides only while it is already showing. A first show, a re-entry after the pointer left,
 *   and any layout change (resize, a group opening, a scroll area growing) land in place.
 * - `follow` lists the items it follows on pointer hover and on keyboard focus (:focus-visible),
 *   the same way. Disabled items hide it.
 * - `target` is a state-driven item (the selected page, a keyboard-highlighted option). When the
 *   pointer is not over a `follow` item, the layer sits on the target, or hides when there is none.
 * - Under prefers-reduced-motion the layer has no transition (glide.module.css), so it jumps.
 * - The container gets data-glide while the layer is live; components drop their own CSS fill
 *   under that attribute, so without script (or before mount) items paint their own fill.
 * - A target may set --glide-fill to choose its fill (e.g. a danger row); otherwise the layer's
 *   own CSS background applies.
 *
 * Decorative only: it never touches roles, aria-* state, tabIndex or focus.
 */

const DISABLED = '[aria-disabled="true"], :disabled, [data-disabled]';

export interface GlideOptions {
  containerRef: RefObject<HTMLElement | null>;
  layerRef: RefObject<HTMLElement | null>;
  /** CSS selector for items the layer follows on hover and keyboard focus. */
  follow?: string;
  /** Returns the state-driven item (selected or highlighted), or null. Read after every render. */
  target?: () => HTMLElement | null;
  /** Selector for the painted part inside a matched item (e.g. the row inside a focusable wrapper). */
  paint?: string;
  /** Selector for parts inside a followed item that never move the layer (e.g. a row's open detail panel). */
  ignore?: string;
  /** Turn the layer off (e.g. a closed rail that keeps its own fills). */
  enabled?: boolean;
}

interface Placed {
  el: HTMLElement;
  top: number;
  left: number;
  width: number;
  height: number;
}

function measure(container: HTMLElement, el: HTMLElement): Omit<Placed, "el"> {
  const box = container.getBoundingClientRect();
  const rect = el.getBoundingClientRect();
  // A container inside a scaling popover (open animation) reports scaled rects: undo the scale.
  const sx = container.offsetWidth ? box.width / container.offsetWidth || 1 : 1;
  const sy = container.offsetHeight ? box.height / container.offsetHeight || 1 : 1;
  return {
    left: (rect.left - box.left) / sx - container.clientLeft + container.scrollLeft,
    top: (rect.top - box.top) / sy - container.clientTop + container.scrollTop,
    width: rect.width / sx,
    height: rect.height / sy,
  };
}

function usable(el: HTMLElement | null, container: HTMLElement): el is HTMLElement {
  if (!el || !el.isConnected || !container.contains(el)) return false;
  if (el.closest("[inert]") || el.matches(DISABLED)) return false;
  return el.getClientRects().length > 0;
}

export function useGlide({ containerRef, layerRef, follow, target, paint, ignore, enabled = true }: GlideOptions) {
  const placed = useRef<Placed | null>(null);
  const hovered = useRef<HTMLElement | null>(null);
  const focused = useRef<HTMLElement | null>(null);
  // The latest of hover and keyboard focus wins, so arrowing with the pointer resting on the list moves it.
  const recent = useRef<"hover" | "focus">("hover");
  const targetRef = useRef(target);

  const api = useRef({
    /** Where the layer should be now: the latest of hover and keyboard focus, then the state target. */
    want(container: HTMLElement): HTMLElement | null {
      const pair = recent.current === "focus" ? [focused.current, hovered.current] : [hovered.current, focused.current];
      for (const el of [...pair, targetRef.current?.() ?? null]) {
        if (usable(el, container)) return (paint && el.querySelector<HTMLElement>(paint)) || el;
      }
      return null;
    },
    hide(layer: HTMLElement) {
      layer.removeAttribute("data-shown");
      placed.current = null;
    },
    place(container: HTMLElement, layer: HTMLElement, el: HTMLElement, glide: boolean) {
      const next = measure(container, el);
      const last = placed.current;
      if (last && last.el === el && Math.abs(last.top - next.top) < 0.5 && Math.abs(last.left - next.left) < 0.5
        && Math.abs(last.width - next.width) < 0.5 && Math.abs(last.height - next.height) < 0.5) return;
      // Size the layer to the scroll area. Zero it first so it never props the scroll area open.
      layer.style.width = "0px";
      layer.style.height = "0px";
      const w = Math.max(container.scrollWidth, container.clientWidth);
      const h = Math.max(container.scrollHeight, container.clientHeight);
      layer.style.width = `${w}px`;
      layer.style.height = `${h}px`;
      const style = getComputedStyle(el);
      const radius = style.borderRadius || "0px";
      // Rounded to 1/100 px so sub-pixel noise never prints as 1e-14px.
      const round = (n: number) => Math.round(n * 100) / 100;
      const right = round(Math.max(0, w - next.left - next.width));
      const bottom = round(Math.max(0, h - next.top - next.height));
      const shown = layer.hasAttribute("data-shown");
      const move = glide && shown && last !== null;
      // A landing keeps the fade but skips the clip move.
      if (!move) layer.style.transitionProperty = "opacity";
      layer.style.clipPath = `inset(${round(next.top)}px ${right}px ${bottom}px ${round(next.left)}px round ${radius})`;
      const fill = style.getPropertyValue("--glide-fill").trim();
      if (fill) layer.style.backgroundColor = fill;
      else layer.style.removeProperty("background-color");
      layer.setAttribute("data-shown", "");
      if (!move) {
        void layer.offsetHeight;
        layer.style.transitionProperty = "";
      }
      placed.current = { el, ...next };
    },
    update(glide: boolean) {
      const container = containerRef.current;
      const layer = layerRef.current;
      if (!container || !layer) return;
      const el = api.current.want(container);
      if (!el) api.current.hide(layer);
      else api.current.place(container, layer, el, glide);
    },
  });

  // Listeners live on the current container node. Portaled panels mount and unmount with their
  // menu, so rebind whenever the node (or the options) change instead of once on mount.
  const bound = useRef<{ node: HTMLElement; follow?: string; ignore?: string; off: () => void } | null>(null);

  function bind(node: HTMLElement): () => void {
    function itemFrom(eventTarget: EventTarget | null): HTMLElement | null {
      if (!follow || !(eventTarget instanceof Element)) return null;
      const item = eventTarget.closest<HTMLElement>(follow);
      if (!item || !node.contains(item)) return null;
      // An ignored part inside this container (not one around it, like a panel holding a nested list)
      // never moves the layer, nor does anything in it.
      const skip = ignore ? eventTarget.closest(ignore) : null;
      return skip && node.contains(skip) ? null : item;
    }
    function onOver(event: PointerEvent) {
      if (event.pointerType === "touch") return;
      const item = itemFrom(event.target);
      if (item === hovered.current) return;
      hovered.current = item;
      if (item) recent.current = "hover";
      api.current.update(true);
    }
    function onLeave() {
      if (!hovered.current) return;
      hovered.current = null;
      api.current.update(true);
    }
    function onFocusIn(event: FocusEvent) {
      const item = itemFrom(event.target);
      let visible = false;
      try {
        visible = event.target instanceof Element && event.target.matches(":focus-visible");
      } catch {
        visible = false;
      }
      focused.current = item && visible ? item : null;
      if (focused.current) recent.current = "focus";
      api.current.update(true);
    }
    function onFocusOut(event: FocusEvent) {
      if (event.relatedTarget instanceof Node && node.contains(event.relatedTarget)) return;
      if (!focused.current) return;
      focused.current = null;
      api.current.update(true);
    }
    // Layout changes land in place: forget the last spot, then re-place without a glide.
    function relayout() {
      if (placed.current) placed.current = { ...placed.current, top: Number.NaN };
      api.current.update(false);
    }
    if (follow) {
      node.addEventListener("pointerover", onOver);
      node.addEventListener("pointerleave", onLeave);
      node.addEventListener("focusin", onFocusIn);
      node.addEventListener("focusout", onFocusOut);
    }
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(relayout);
    observer?.observe(node);
    window.addEventListener("resize", relayout);
    return () => {
      node.removeEventListener("pointerover", onOver);
      node.removeEventListener("pointerleave", onLeave);
      node.removeEventListener("focusin", onFocusIn);
      node.removeEventListener("focusout", onFocusOut);
      observer?.disconnect();
      window.removeEventListener("resize", relayout);
    };
  }

  // After every render: bind to the live container, mark it, and keep the layer on its target.
  useLayoutEffect(() => {
    targetRef.current = target;
    const container = containerRef.current;
    const layer = layerRef.current;
    const current = bound.current;
    const live = enabled && container && layer ? container : null;
    if (current && (current.node !== live || current.follow !== follow || current.ignore !== ignore)) {
      current.off();
      current.node.removeAttribute("data-glide");
      bound.current = null;
      hovered.current = null;
      focused.current = null;
      placed.current = null;
    }
    if (layer && !live) api.current.hide(layer);
    if (!live || !layer) return;
    if (!bound.current) bound.current = { node: live, follow, ignore, off: bind(live) };
    live.setAttribute("data-glide", "");
    api.current.update(true);
  });

  useEffect(
    () => () => {
      bound.current?.off();
      bound.current = null;
    },
    [],
  );
}
