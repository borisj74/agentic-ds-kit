import type { CSSProperties, ReactNode } from "react";
import { Avatar } from "../Avatar";
import { INVOICE_BOX } from "./sampleInvoice.layout";
import styles from "./SampleInvoicePage.module.css";

export interface SampleInvoiceLine {
  description: string;
  quantity: number;
  unitPrice: string;
  amount: string;
}

/** One sample invoice, as printed by the vendor. */
export interface SampleInvoice {
  sender: { name: string; initials: string; lines: string[] };
  billTo: string[];
  number: string;
  date: string;
  due: string;
  po: string;
  lines: SampleInvoiceLine[];
  subtotal: string;
  taxLabel: string;
  tax: string;
  total: string;
  terms: string;
  notes: string;
}

type Box = { x: number; y: number; w: number; h?: number };

const at = ({ x, y, w, h }: Box): CSSProperties => ({
  left: `${x}%`,
  top: `${y}%`,
  width: `${w}%`,
  height: h === undefined ? undefined : `${h}%`,
});

function Block({ box, className, children }: { box: Box; className?: string; children: ReactNode }) {
  return (
    <span className={[styles.block, className].filter(Boolean).join(" ")} style={at(box)}>
      {children}
    </span>
  );
}

/* Table columns and rows, in percent of the page. */
const COLUMNS = { description: { x: 8, w: 44 }, quantity: { x: 52, w: 8 }, unitPrice: { x: 60, w: 14 }, amount: { x: 74, w: 18 } };
const TABLE_TOP = 31;
const ROW = 4.6;

/**
 * The sample invoice page for ReviewQueueScreen's sample items and the DocumentPreview docs: a
 * vendor block with its mark, the invoice heading and its numbers, bill-to, three line items,
 * totals that add up, notes and payment terms. Laid out in percent so DocumentPreview zooms it as
 * one piece. It repeats what the fields beside it say, so it is hidden from assistive tech.
 */
export function SampleInvoicePage({ invoice }: { invoice: SampleInvoice }) {
  const head = TABLE_TOP;
  return (
    <div className={styles.page} aria-hidden="true">
      <span className={styles.logo} style={at({ x: 8, y: 4.6, w: 10 })}>
        <Avatar name={invoice.sender.name} initials={invoice.sender.initials} shape="square" size="lg" />
      </span>
      <Block box={INVOICE_BOX.vendor} className={styles.vendor}>
        {invoice.sender.name}
      </Block>
      <Block box={{ x: 20, y: 8.6, w: 36 }} className={styles.address}>
        {invoice.sender.lines.map((line) => (
          <span key={line}>{line}</span>
        ))}
      </Block>

      <Block box={{ x: 60, y: 4.6, w: 32 }} className={styles.heading}>
        Invoice
      </Block>
      {(
        [
          ["Invoice no.", "number"],
          ["Invoice date", "date"],
          ["Due date", "due"],
          ["PO number", "po"],
        ] as const
      ).map(([label, key]) => (
        <span key={key}>
          <Block box={{ x: 60, y: INVOICE_BOX[key].y, w: 14, h: INVOICE_BOX[key].h }} className={styles.label}>
            {label}
          </Block>
          <Block box={INVOICE_BOX[key]} className={styles.value}>
            {invoice[key]}
          </Block>
        </span>
      ))}

      <Block box={{ x: 8, y: 17, w: 40 }} className={styles.address}>
        <span className={styles.caption}>Bill to</span>
        {invoice.billTo.map((line, index) => (
          <span key={line} className={index === 0 ? styles.strong : undefined}>
            {line}
          </span>
        ))}
      </Block>

      <span className={styles.rule} style={at({ x: 8, y: head + ROW - 0.6, w: 84 })} />
      <Block box={{ ...COLUMNS.description, y: head, h: ROW }} className={styles.th}>
        Description
      </Block>
      <Block box={{ ...COLUMNS.quantity, y: head, h: ROW }} className={`${styles.th} ${styles.end}`}>
        Qty
      </Block>
      <Block box={{ ...COLUMNS.unitPrice, y: head, h: ROW }} className={`${styles.th} ${styles.end}`}>
        Unit price
      </Block>
      <Block box={{ ...COLUMNS.amount, y: head, h: ROW }} className={`${styles.th} ${styles.end}`}>
        Amount
      </Block>
      {invoice.lines.map((line, index) => {
        const y = head + ROW * (index + 1);
        return (
          <span key={line.description}>
            <Block box={{ ...COLUMNS.description, y, h: ROW }} className={styles.cell}>
              {line.description}
            </Block>
            <Block box={{ ...COLUMNS.quantity, y, h: ROW }} className={`${styles.cell} ${styles.end}`}>
              {line.quantity}
            </Block>
            <Block box={{ ...COLUMNS.unitPrice, y, h: ROW }} className={`${styles.cell} ${styles.end}`}>
              {line.unitPrice}
            </Block>
            <Block box={{ ...COLUMNS.amount, y, h: ROW }} className={`${styles.cell} ${styles.end}`}>
              {line.amount}
            </Block>
            <span className={styles.hairline} style={at({ x: 8, y: y + ROW - 0.2, w: 84 })} />
          </span>
        );
      })}

      <Block box={{ x: 60, y: INVOICE_BOX.subtotal.y, w: 14, h: INVOICE_BOX.subtotal.h }} className={styles.label}>
        Subtotal
      </Block>
      <Block box={INVOICE_BOX.subtotal} className={`${styles.value} ${styles.end}`}>
        {invoice.subtotal}
      </Block>
      <Block box={{ x: 60, y: INVOICE_BOX.tax.y, w: 14, h: INVOICE_BOX.tax.h }} className={styles.label}>
        {invoice.taxLabel}
      </Block>
      <Block box={INVOICE_BOX.tax} className={`${styles.value} ${styles.end}`}>
        {invoice.tax}
      </Block>
      <span className={styles.rule} style={at({ x: 60, y: INVOICE_BOX.total.y - 0.6, w: 32 })} />
      <Block box={{ x: 60, y: INVOICE_BOX.total.y, w: 14, h: INVOICE_BOX.total.h }} className={styles.totalLabel}>
        Total due
      </Block>
      <Block box={INVOICE_BOX.total} className={`${styles.total} ${styles.end}`}>
        {invoice.total}
      </Block>

      <Block box={{ x: 8, y: 59, w: 44 }} className={styles.address}>
        <span className={styles.caption}>Notes</span>
        <span>{invoice.notes}</span>
      </Block>

      <span className={styles.rule} style={at({ x: 8, y: 82, w: 84 })} />
      <Block box={{ x: 8, y: 84, w: 84 }} className={styles.address}>
        <span className={styles.caption}>Payment terms</span>
        <span>{invoice.terms}</span>
      </Block>
      <Block box={{ x: 8, y: 94, w: 84 }} className={styles.footer}>
        {`${invoice.sender.name} · ${invoice.sender.lines.join(" · ")}`}
      </Block>
    </div>
  );
}
