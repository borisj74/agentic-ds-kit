"use client";

import { useState } from "react";
import type { NumberTransitionProps } from "./NumberTransition.types";
import { cx } from "../shared/cx";
import styles from "./NumberTransition.module.css";
import { nisthaAttr } from "../shared/inspect";

export type { NumberTransitionProps, NumberTransitionSize } from "./NumberTransition.types";

function visibleCharacter(character: string): string {
  return character === " " ? "\u00a0" : character;
}

/** Rolls each changed character of `text` up or down; still on the first render. */
function useRoll(text: string, numeric: number) {
  const [frame, setFrame] = useState(() => ({
    previous: text,
    current: text,
    currentValue: numeric,
    direction: "up" as "up" | "down",
    id: 0,
  }));

  if (frame.current !== text) {
    setFrame({
      previous: frame.current,
      current: text,
      currentValue: numeric,
      direction:
        Number.isFinite(numeric) && Number.isFinite(frame.currentValue) && numeric < frame.currentValue ? "down" : "up",
      id: frame.id + 1,
    });
  }
  return frame;
}

function RollCells({ frame }: { frame: ReturnType<typeof useRoll> }) {
  const length = Math.max(frame.previous.length, frame.current.length);
  const previousCharacters = frame.previous.padStart(length, " ").split("");
  const currentCharacters = frame.current.padStart(length, " ").split("");
  return (
    <span className={styles.content} aria-hidden="true">
      {currentCharacters.map((character, index) => {
        const previousCharacter = previousCharacters[index];
        const changed = previousCharacter !== character;
        return (
          <span
            className={`${styles.cell}${changed ? ` ${styles.changing}` : ""}`}
            data-direction={frame.direction}
            key={`${frame.id}-${index}`}
          >
            {changed ? <span className={styles.old}>{visibleCharacter(previousCharacter)}</span> : null}
            <span className={styles.new}>{visibleCharacter(character)}</span>
          </span>
        );
      })}
    </span>
  );
}

/**
 * Internal: the roll alone, in the parent's type, with the text for assistive tech and no live region.
 * Scorecard uses it so a value that changes ticks without announcing every dashboard number.
 */
export function NumberRoll({ text: given }: { text: string }) {
  const text = String(given ?? "");
  const frame = useRoll(text, Number(text.replace(/[^0-9.-]/g, "")));
  return (
    <>
      <span className={styles.srOnly}>{text}</span>
      <RollCells frame={frame} />
    </>
  );
}

export function NumberTransition({
  value,
  format,
  size = "md",
  label,
  className,
  ref,
  ...rest
}: NumberTransitionProps) {
  const formattedValue = String(format ? format(value) : value);
  const frame = useRoll(formattedValue, Number(value));

  return (
    <span
      {...rest} {...nisthaAttr("numbertransition", rest)}
      ref={ref}
      className={cx(styles.root, styles[size], className)}
      aria-live="polite"
    >
      <span className={styles.srOnly}>{label ?? formattedValue}</span>
      <RollCells frame={frame} />
    </span>
  );
}
