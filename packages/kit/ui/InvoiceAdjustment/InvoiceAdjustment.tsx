"use client";

import { useId } from "react";
import { ArrowRight } from "lucide-react";
import { ICON_STROKE } from "../../lib/icon";
import { Badge } from "../Badge";
import { Button } from "../Button";
import { Card } from "../Card";
import { InvoiceDocument } from "../InvoiceDocument";
import { ListView } from "../ListView";
import type { ListViewItem } from "../ListView/ListView.types";
import { cx } from "../shared/cx";
import { markupLine } from "./invoiceAdjustment.logic";
import type { InvoiceAdjustmentProps } from "./InvoiceAdjustment.types";
import styles from "./InvoiceAdjustment.module.css";
import { nisthaAttr } from "../shared/inspect";

export type {
  InvoiceAdjustmentProps,
  InvoiceAdjustmentInvoice,
  InvoiceAdjustmentEvidence,
  InvoiceAdjustmentEffect,
} from "./InvoiceAdjustment.types";

/**
 * Block: one issued invoice marked up in place with the agent's proposed credit note. The invoice
 * (InvoiceDocument, removed lines struck through, added lines tinted, totals before → after) beside
 * why the agent proposes it with numbered evidence (ListView), what issuing it changes, and
 * Reject / Edit / Issue credit note, the one solid primary.
 */
export function InvoiceAdjustment(props: InvoiceAdjustmentProps) {
  const {
    title,
    badge = "Needs you",
    agent,
    time,
    invoice,
    onDownload,
    reason,
    evidence = [],
    onOpenEvidence,
    effects,
    effectsNote,
    onReject,
    onEdit,
    onIssue,
    issueLabel = "Issue credit note",
    className,
    ref,
    ...rest
  } = props;
  const titleId = useId();

  // Numbered in order at the start of each row (Avatar initials take letters only), the open icon at the end.
  const evidenceItems: ListViewItem[] = evidence.map((item, index) => ({
    id: item.id,
    primary: `${index + 1}. ${item.title}`,
    secondary: item.detail,
    actions: onOpenEvidence ? [{ id: "open", label: `Open ${item.title}`, icon: "ExternalLink" }] : undefined,
  }));

  // The decision row ends the If you issue it Card: three kit Buttons (Card footer actions take two).
  // Reject and Edit outline, Issue the solid primary last; below 30rem Issue goes first, full width.
  const hasActions = Boolean(onReject || onEdit || onIssue);

  return (
    <section {...rest} {...nisthaAttr("invoiceadjustment", rest)} ref={ref} className={cx(styles.root, className)} aria-labelledby={titleId}>
      <header className={styles.heading}>
        <div className={styles.titleRow}>
          <h2 id={titleId} className={styles.title}>
            {title}
          </h2>
          {badge ? (
            <Badge tone="warning" size="sm">
              {badge}
            </Badge>
          ) : null}
        </div>
        <p className={styles.description}>{markupLine(agent, invoice.number, invoice.lines, time)}</p>
      </header>

      <div className={cx("layout-split--primary", styles.split)}>
        <InvoiceDocument {...invoice} kind="invoice" onDownload={onDownload} />

        <div className={styles.side}>
          <Card title="Why the agent proposes it" description={reason} flush={evidenceItems.length > 0}>
            {evidenceItems.length ? (
              <ListView
                label="Evidence"
                items={evidenceItems}
                size="sm"
                flush
                onAction={(itemId) => onOpenEvidence?.(itemId)}
              />
            ) : null}
          </Card>

          <Card title="If you issue it">
            <div className={styles.effects}>
              <dl className={styles.effectList}>
                {effects.map((effect) => (
                  <div key={effect.id} className={styles.effectRow}>
                    <dt className={styles.effectLabel}>{effect.label}</dt>
                    <dd className={styles.effectValue}>
                      {effect.before ? (
                        <>
                          <span className={styles.effectBefore}>{effect.before}</span>
                          <ArrowRight size={16} strokeWidth={ICON_STROKE} aria-hidden="true" className={styles.arrow} />
                          <span className={styles.srOnly}> to </span>
                        </>
                      ) : null}
                      <span className={styles.effectAfter}>{effect.value}</span>
                    </dd>
                  </div>
                ))}
              </dl>
              {effectsNote ? <p className={styles.note}>{effectsNote}</p> : null}
              {hasActions ? (
                <div className={styles.actions}>
                  {onReject ? (
                    <Button appearance="outline" mode="neutral" onClick={onReject}>
                      Reject
                    </Button>
                  ) : null}
                  {onEdit ? (
                    <Button appearance="outline" mode="neutral" onClick={onEdit}>
                      Edit
                    </Button>
                  ) : null}
                  {onIssue ? (
                    <Button className={styles.issue} iconStart="Check" onClick={onIssue}>
                      {issueLabel}
                    </Button>
                  ) : null}
                </div>
              ) : null}
            </div>
          </Card>
        </div>
      </div>
    </section>
  );
}
