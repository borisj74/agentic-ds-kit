"use client";

import { useEffect, useRef } from "react";
import { SegmentedControl } from "agentic-ds-kit";
import styles from "../playground.module.css";

export interface PreviewState {
  id: string;
  label: string;
}

/**
 * The preview's states as a kit SegmentedControl in the toolbar, right after Preview / Code. One
 * state: nothing. When the toolbar is too narrow, the control scrolls sideways in its own area
 * instead of wrapping, fades the edge that has more to scroll and snaps to whole segments.
 */
export function PreviewStateSwitch({
  states,
  value,
  onChange,
}: {
  states: readonly PreviewState[];
  value: string;
  onChange: (id: string) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const shown = useRef(false);

  // data-overflow says which side has more to scroll, so the CSS fades only that edge.
  useEffect(() => {
    const area = ref.current;
    if (!area) return;
    function measure() {
      if (!area) return;
      const start = area.scrollLeft > 1;
      const end = area.scrollLeft + area.clientWidth < area.scrollWidth - 1;
      area.dataset.overflow = start && end ? "both" : start ? "start" : end ? "end" : "none";
    }
    measure();
    area.addEventListener("scroll", measure, { passive: true });
    const observer = new ResizeObserver(measure);
    observer.observe(area);
    if (area.firstElementChild) observer.observe(area.firstElementChild);
    return () => {
      area.removeEventListener("scroll", measure);
      observer.disconnect();
    };
  }, [states.length]);

  // The selected segment scrolls into view on load and on every ?state= change, and again when
  // the area's width settles (the toolbar lays out after hydration). Smooth only after the first
  // reveal, and never with reduced motion.
  useEffect(() => {
    const area = ref.current;
    if (!area) return;
    function reveal(fromResize: boolean) {
      const segment = area?.querySelector<HTMLElement>('[role="radio"][aria-checked="true"]');
      if (!area || !segment) return;
      // A resize while the toolbar is off screen must not pull the page back to it.
      if (fromResize) {
        const box = area.getBoundingClientRect();
        if (box.bottom < 0 || box.top > window.innerHeight) return;
      }
      const still = !shown.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      segment.scrollIntoView({ block: "nearest", inline: "nearest", behavior: still ? "auto" : "smooth" });
      shown.current = true;
    }
    reveal(false);
    const observer = new ResizeObserver(() => reveal(true));
    observer.observe(area);
    return () => observer.disconnect();
  }, [value]);

  if (states.length < 2) return null;
  return (
    <div ref={ref} className={styles.stateScroll}>
      <SegmentedControl
        size="sm"
        ariaLabel="Preview state"
        value={value}
        onChange={onChange}
        items={states.map((state) => ({ value: state.id, label: state.label }))}
      />
    </div>
  );
}
