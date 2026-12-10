"use client";

import { useState } from "react";
import { Slider } from "../../../../packages/kit/ui/Slider";
import type { SliderProps } from "../../../../packages/kit/ui/Slider";

/**
 * Canvas-local state holder: Slider is controlled-only (`value` is required and
 * it never stores state), so this wrapper keeps the value and renders the real
 * kit Slider. Optional readout shows the current value beside it.
 */
export function ControlledSlider({
  initial,
  readout = true,
  width = 280,
  ...props
}: Omit<SliderProps, "value" | "onValueChange"> & { initial: number | number[]; readout?: boolean; width?: number }) {
  const [value, setValue] = useState<number | number[]>(initial);
  const isVertical = props.orientation === "vertical";
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "var(--space-4)" }}>
      <div style={isVertical ? undefined : { width }}>
        <Slider {...props} value={value} onValueChange={setValue} />
      </div>
      {readout ? (
        <span style={{ fontFamily: "var(--font-mono)", fontSize: "var(--type-size-caption)", color: "var(--text-fg-muted)" }}>
          {Array.isArray(value) ? value.join(" – ") : value}
        </span>
      ) : null}
    </div>
  );
}
