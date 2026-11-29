"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { Tabs } from "agentic-ds-kit";

export interface PreviewState {
  id: string;
  label: string;
}

/**
 * The preview's states as a row of kit Tabs over the frame, which sits in the tab panel. One
 * state: no row, just the frame. The row scrolls sideways when it doesn't fit.
 */
export function PreviewStateTabs({
  states,
  value,
  onChange,
  children,
}: {
  states: readonly PreviewState[];
  value: string;
  onChange: (id: string) => void;
  /** The preview frame for the selected state. */
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  // A link can open a state whose tab sits past the edge of a narrow row: scroll it into view.
  useEffect(() => {
    const tab = ref.current?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]');
    const list = tab?.parentElement;
    if (!tab || !list) return;
    const start = tab.offsetLeft;
    const end = start + tab.offsetWidth;
    if (start < list.scrollLeft) list.scrollLeft = start;
    else if (end > list.scrollLeft + list.clientWidth) list.scrollLeft = end - list.clientWidth;
  }, [value]);

  if (states.length < 2) return <>{children}</>;
  return (
    <Tabs
      ref={ref}
      size="sm"
      ariaLabel="Preview state"
      overflow="scroll"
      value={value}
      onChange={onChange}
      items={states.map((state) => ({ id: state.id, label: state.label, content: children }))}
    />
  );
}
