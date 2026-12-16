"use client";

import { Button } from "agentic-ds-kit";
import styles from "./ComponentDoc.module.css";

export interface DemoAction {
  label: string;
  onClick: () => void;
  /** Lucide export name for the leading icon. */
  icon?: string;
}

/**
 * Demo actions for a component preview (Reset, Increase, Clear), as small ghost Buttons in one
 * row under the component, inside the canvas. Props are shown through the Variants and the code
 * snippets, so these are only for replaying a demo, never for switching props.
 */
export function DemoActions({ onReset, actions = [] }: { onReset?: () => void; actions?: DemoAction[] }) {
  const all: DemoAction[] = [
    ...(onReset ? [{ label: "Reset", icon: "RotateCcw", onClick: onReset }] : []),
    ...actions,
  ];
  if (all.length === 0) return null;
  return (
    <div className={styles.demoActions}>
      {all.map((action) => (
        <Button
          key={action.label}
          size="sm"
          appearance="ghost"
          mode="neutral"
          iconStart={action.icon}
          onClick={action.onClick}
        >
          {action.label}
        </Button>
      ))}
    </div>
  );
}
