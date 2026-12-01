"use client";

import { cloneElement, isValidElement, useLayoutEffect, useState, type ReactNode, type Ref } from "react";
import { mergeRefs } from "../shared/mergeRefs";

function toMs(value: string) {
  const text = value.trim();
  const number = parseFloat(text);
  if (!Number.isFinite(number)) return 0;
  return text.endsWith("ms") ? number : number * 1000;
}

const TABLE_GROUPS = new Set(["TBODY", "THEAD", "TFOOT"]);

/** What to fade: a table row fades its cells and a row group its rows' cells, so table markup stays whole. */
function fadeTargets(element: Element): Element[] {
  if (element.tagName === "TR") return Array.from(element.children);
  if (TABLE_GROUPS.has(element.tagName)) return Array.from(element.children).flatMap(fadeTargets);
  return [element];
}

/**
 * Skeleton's handoff: shows the placeholder while loading, then the children, in place, with no
 * wrapper element. When loading turns off while on screen, the elements that took the
 * placeholder's spot fade in out of a light blur on the enter timing (Web Animations, opacity and
 * filter only); table rows fade their cells. Content that renders loaded from the start, and
 * everything under reduced motion, just appears.
 */
export function SkeletonSwap({
  loading,
  placeholder,
  children,
}: {
  loading: boolean;
  placeholder: ReactNode;
  children: ReactNode;
}) {
  const [was, setWas] = useState(loading);
  const [swaps, setSwaps] = useState(0);
  if (loading !== was) {
    setWas(loading);
    if (!loading) setSwaps((count) => count + 1);
  }

  // Where the placeholder sits: its parent and the nodes beside it, so the content that replaces it
  // can be found without wrapping it.
  // Kept the same while the placeholder stays in the same parent, so the ref callback never loops.
  const [spot, setSpot] = useState<{ parent: Node; others: Set<Node> } | null>(null);
  const record = (element: HTMLElement | null) => {
    const parent = element?.parentNode;
    if (!element || !parent) return;
    setSpot((current) =>
      current?.parent === parent
        ? current
        : { parent, others: new Set(Array.from(parent.childNodes).filter((node) => node !== element)) },
    );
  };

  useLayoutEffect(() => {
    if (swaps === 0) return;
    const where = spot;
    if (!where || typeof getComputedStyle !== "function") return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const tokens = getComputedStyle(document.documentElement);
    const duration = toMs(tokens.getPropertyValue("--motion-enter-duration"));
    if (!duration) return;
    const easing = tokens.getPropertyValue("--motion-enter-easing").trim() || "ease-out";
    const blur = tokens.getPropertyValue("--motion-enter-blur").trim() || "0px";
    const added = Array.from(where.parent.childNodes).filter(
      (node): node is Element => node.nodeType === 1 && !where.others.has(node),
    );
    const animations = added
      .flatMap(fadeTargets)
      .filter((target) => typeof target.animate === "function")
      .map((target) =>
        target.animate([{ opacity: 0, filter: `blur(${blur})` }, { opacity: 1, filter: "blur(0px)" }], { duration, easing }),
      );
    return () => animations.forEach((animation) => animation.cancel());
    // Only a new swap should fade; spot is read as it was when the placeholder left.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [swaps]);

  if (loading) {
    if (!isValidElement<{ ref?: Ref<HTMLElement> }>(placeholder)) return <>{placeholder}</>;
    return cloneElement(placeholder, { ref: mergeRefs(placeholder.props.ref, record) });
  }
  return <>{children}</>;
}
