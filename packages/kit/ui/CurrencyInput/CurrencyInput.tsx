"use client";

import { FormattedNumberField } from "../NumberInput/FormattedNumberField";
import type { CurrencyInputProps } from "./CurrencyInput.types";
import { nisthaAttr } from "../shared/inspect";

export type { CurrencyInputProps } from "./CurrencyInput.types";

/**
 * The canvas for this component is at tempo/designs/design-system/text-inputs/index.canvas.tsx.
 * If you adjust this component in any way, ensure the canvas and its asset
 * declaration stay consistent.
 */
export function CurrencyInput({ currency = "USD", step = 0.01, ...props }: CurrencyInputProps) {
  return <FormattedNumberField {...props} {...nisthaAttr("currencyinput")} currency={currency} step={step} />;
}
