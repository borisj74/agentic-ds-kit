"use client";

import { useState } from "react";
import { DocumentPreview } from "agentic-ds-kit";
import type { DocumentPreviewRegion } from "agentic-ds-kit";
// The same sample invoice ReviewQueueScreen's sample items show, from the kit source.
import { SampleInvoicePage } from "../../packages/kit/ui/ReviewQueueScreen/SampleInvoicePage";
import { INVOICE_BOX } from "../../packages/kit/ui/ReviewQueueScreen/sampleInvoice.layout";
import {
  SAMPLE_GLOBEX_LINES,
  SAMPLE_GLOBEX_SENDER,
  SAMPLE_GLOBEX_VALUES,
  sampleInvoice,
} from "../../packages/kit/ui/ReviewQueueScreen/reviewQueue.sample";
import { AgentDocFrame } from "./AgentDocFrame";
import frames from "./ComponentDoc.module.css";
import styles from "./DocumentPreviewDoc.module.css";

const INVOICE = sampleInvoice(SAMPLE_GLOBEX_VALUES, SAMPLE_GLOBEX_SENDER, SAMPLE_GLOBEX_LINES);

/* Globex's invoice as the agent read it: the PO number has an open issue, the date is a little unsure. */
const REGIONS: DocumentPreviewRegion[] = [
  { id: "vendor", label: "Vendor, 96% confidence", box: INVOICE_BOX.vendor },
  { id: "number", label: "Invoice number, 96% confidence", box: INVOICE_BOX.number },
  { id: "date", label: "Invoice date, 88% confidence", box: INVOICE_BOX.date },
  { id: "due", label: "Due date, 96% confidence", box: INVOICE_BOX.due },
  { id: "po", label: "PO number, issue: PO-7782 not found, 61% · Low confidence", box: INVOICE_BOX.po, tone: "issue" },
  { id: "subtotal", label: "Subtotal, 96% confidence", box: INVOICE_BOX.subtotal },
  { id: "tax", label: "Tax, 66% · Low confidence", box: INVOICE_BOX.tax, tone: "low" },
  { id: "total", label: "Invoice total, 96% confidence", box: INVOICE_BOX.total },
];

const page = <SampleInvoicePage invoice={INVOICE} />;
const noop = () => {};

export function DocumentPreviewDoc() {
  const [active, setActive] = useState<string | null>(null);
  return (
    <AgentDocFrame
      id="documentpreview"
      name="DocumentPreview"
      lede="One page with the values an agent read from it highlighted. Not InvoiceDocument. Not RedactionPreview."
      summary="Select a highlight to make it active. The issue is the full warning tone, low confidence a softer dashed tint, and each name says so."
      preview={
        <DocumentPreview
          className={`${frames.frameFull} ${styles.frame}`}
          fileName="Globex-INV-7731.pdf"
          regions={REGIONS}
          activeId={active}
          onRegionSelect={setActive}
          onDownload={noop}
        >
          {page}
        </DocumentPreview>
      }
      usage="DocumentPreview is the page half of a review: pass an image of the page (src) or draw it as children, and give each extracted value a box in percent. Link it to your fields with activeId and onRegionSelect, so focusing a field lights its value and picking a value focuses its field. ReviewQueueScreen uses it this way, with this same sample invoice."
      code={`<DocumentPreview
  fileName="INV-7731.pdf"
  src={pageImage}
  alt="Invoice INV-7731, page 1"
  regions={regions}          // { id, label, box: { x, y, w, h }, tone?: "low" | "issue" }
  activeId={activeField}
  onRegionSelect={focusField}
  onDownload={download}
/>`}
      variants={[
        {
          title: "Active on a low-confidence value",
          about: "The tax line is linked to the field being edited: the strong outline sits over its soft warning tint.",
          code: `<DocumentPreview fileName="INV-7731.pdf" src={pageImage} regions={regions} activeId="tax" />`,
          render: (
            <DocumentPreview className={`${frames.frameFull} ${styles.frame}`} fileName="Globex-INV-7731.pdf" regions={REGIONS} activeId="tax">
              {page}
            </DocumentPreview>
          ),
        },
        {
          title: "Zoomed to 150%",
          about: "Zoom scales the page and its highlights together; the page scrolls in its frame.",
          code: `<DocumentPreview fileName="INV-7731.pdf" src={pageImage} regions={regions} defaultZoom={150} />`,
          render: (
            <DocumentPreview className={`${frames.frameFull} ${styles.frame}`} fileName="Globex-INV-7731.pdf" regions={REGIONS} defaultZoom={150}>
              {page}
            </DocumentPreview>
          ),
        },
        {
          title: "Loading",
          about: "The toolbar stays; the page is a Skeleton until the file arrives.",
          code: `<DocumentPreview fileName="INV-7731.pdf" loading />`,
          render: <DocumentPreview className={`${frames.frameFull} ${styles.frame}`} fileName="Globex-INV-7731.pdf" loading />,
        },
      ]}
    />
  );
}
