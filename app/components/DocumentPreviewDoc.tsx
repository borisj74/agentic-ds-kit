"use client";

import { useState } from "react";
import { DocumentPreview } from "agentic-ds-kit";
import type { DocumentPreviewRegion } from "agentic-ds-kit";
import { AgentDocFrame } from "./AgentDocFrame";
import agentDoc from "./AgentDoc.module.css";
import styles from "./DocumentPreviewDoc.module.css";

const VALUES = [
  { id: "vendor", label: "Vendor", value: "Globex Corporation", box: { x: 8, y: 16, w: 40, h: 4 }, confidence: 96 },
  { id: "number", label: "Invoice number", value: "INV-7731", box: { x: 60, y: 16, w: 32, h: 4 }, confidence: 98 },
  { id: "po", label: "PO number", value: "PO-7782", box: { x: 8, y: 30, w: 32, h: 4 }, confidence: 61 },
  { id: "total", label: "Invoice total", value: "$4,514.40", box: { x: 60, y: 85, w: 32, h: 5 }, confidence: 97 },
];

const REGIONS: DocumentPreviewRegion[] = VALUES.map((item) => ({
  id: item.id,
  label: `${item.label}, ${item.confidence}% confidence${item.confidence < 70 ? " (low)" : ""}`,
  box: item.box,
  tone: item.confidence < 70 ? "low" : "default",
}));

/** A plain drawn page: each value at its box, laid out in percent like the regions. */
function Page() {
  return (
    <div className={styles.page} aria-hidden="true">
      <span className={styles.heading}>Invoice</span>
      {VALUES.map((item) => (
        <span
          key={item.id}
          className={styles.value}
          style={{ left: `${item.box.x}%`, top: `${item.box.y}%`, width: `${item.box.w}%`, height: `${item.box.h}%` }}
        >
          {item.value}
        </span>
      ))}
    </div>
  );
}

const noop = () => {};

export function DocumentPreviewDoc() {
  const [active, setActive] = useState<string | null>("po");
  return (
    <AgentDocFrame
      id="documentpreview"
      name="DocumentPreview"
      lede="One page with the values an agent read from it highlighted. Not InvoiceDocument. Not RedactionPreview."
      summary="Select a highlight to make it active. Low confidence is dashed, and its name says so."
      preview={
        <DocumentPreview
          className={`${agentDoc.full} ${styles.frame}`}
          fileName="Globex-INV-7731.pdf"
          regions={REGIONS}
          activeId={active}
          onRegionSelect={setActive}
          onDownload={noop}
        >
          <Page />
        </DocumentPreview>
      }
      usage="DocumentPreview is the page half of a review: pass an image of the page (src) or draw it as children, and give each extracted value a box in percent. Link it to your fields with activeId and onRegionSelect, so focusing a field lights its value and picking a value focuses its field. ReviewQueueScreen uses it this way."
      code={`<DocumentPreview
  fileName="INV-7731.pdf"
  src={pageImage}
  alt="Invoice INV-7731, page 1"
  regions={regions}          // { id, label, box: { x, y, w, h }, tone?: "low" }
  activeId={activeField}
  onRegionSelect={focusField}
  onDownload={download}
/>`}
      variants={[
        {
          title: "Loading",
          about: "The toolbar stays; the page is a Skeleton.",
          code: `<DocumentPreview fileName="INV-7731.pdf" loading />`,
          render: <DocumentPreview className={`${agentDoc.full} ${styles.frame}`} fileName="Globex-INV-7731.pdf" loading />,
        },
      ]}
    />
  );
}
