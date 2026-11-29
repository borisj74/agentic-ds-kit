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
 * instead of wrapping.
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
  // A link can open a state whose segment sits past the edge of a narrow area: scroll it into
  // view, and again when the area's width settles (the toolbar lays out after hydration).
  useEffect(() => {
    const area = ref.current;
    if (!area) return;
    function reveal() {
      const segment = area?.querySelector<HTMLElement>('[role="radio"][aria-checked="true"]');
      if (!area || !segment) return;
      const start = segment.getBoundingClientRect().left - area.getBoundingClientRect().left + area.scrollLeft;
      const end = start + segment.offsetWidth;
      // A segment wider than the area shows from its start.
      if (start < area.scrollLeft || end - start > area.clientWidth) area.scrollLeft = start;
      else if (end > area.scrollLeft + area.clientWidth) area.scrollLeft = end - area.clientWidth;
    }
    reveal();
    const observer = new ResizeObserver(reveal);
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
