"use client";

import { useId, useState } from "react";
import { ChevronRight } from "lucide-react";
import { ICON_STROKE } from "../../lib/icon";
import type { CollapsibleProps } from "./Collapsible.types";
import { cx } from "../shared/cx";
import styles from "./Collapsible.module.css";
import motion from "../shared/motion.module.css";
import { nisthaAttr } from "../shared/inspect";

export type { CollapsibleProps } from "./Collapsible.types";

export function Collapsible({
  trigger,
  children,
  meta,
  defaultOpen = false,
  open: openProp,
  onOpenChange,
  className,
  ref,
  ...rest
}: CollapsibleProps) {
  const isControlled = typeof openProp === "boolean";
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen);
  const open = isControlled ? openProp : uncontrolledOpen;
  const uid = useId();
  const buttonId = `${uid}-trigger`;
  const panelId = `${uid}-panel`;
  const metaId = `${uid}-meta`;

  function setOpen(next: boolean) {
    if (!isControlled) setUncontrolledOpen(next);
    onOpenChange?.(next);
  }

  return (
    <div {...rest} {...nisthaAttr("collapsible", rest)} ref={ref} className={cx(styles.root, className)}>
      <button
        type="button"
        id={buttonId}
        className={styles.header}
        aria-expanded={open}
        aria-controls={panelId}
        aria-describedby={meta ? metaId : undefined}
        onClick={() => setOpen(!open)}
      >
        <ChevronRight
          className={cx(styles.chevron, motion.turn, open && styles.chevronOpen, open && motion.turnOpen)}
          size={16}
          strokeWidth={ICON_STROKE}
          aria-hidden
        />
        <span className={styles.title}>{trigger}</span>
        {meta ? (
          <span id={metaId} className={styles.meta} aria-hidden="true">
            {meta}
          </span>
        ) : null}
      </button>
      <div
        id={panelId}
        role="region"
        aria-labelledby={buttonId}
        className={cx(motion.glide, open && motion.glideOpen)}
        inert={!open}
      >
        <div className={motion.glideInner}>
          <div className={styles.panel}>
            <div className={cx(styles.body, motion.glideFade)}>{children}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
