"use client";

import { FormattedNumberField } from "./FormattedNumberField";
import type { NumberInputProps } from "./NumberInput.types";
import { nisthaAttr } from "../shared/inspect";

export type { NumberInputProps, NumberInputSize } from "./NumberInput.types";

/**
 * The canvas for this component is at tempo/designs/design-system/text-inputs/index.canvas.tsx.
 * If you adjust this component in any way, ensure the canvas and its asset
 * declaration stay consistent.
 */
export function NumberInput(props: NumberInputProps) {
  return <FormattedNumberField {...props} {...nisthaAttr("numberinput")} />;
}
