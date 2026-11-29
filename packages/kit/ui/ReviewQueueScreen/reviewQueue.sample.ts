import { createElement } from "react";
import { SampleInvoicePage, type SampleInvoice, type SampleInvoiceLine } from "./SampleInvoicePage";
import { INVOICE_BOX, type InvoiceFieldId } from "./sampleInvoice.layout";
import type {
  ReviewQueueField,
  ReviewQueueItem,
  ReviewQueuePerson,
  ReviewQueueUser,
  ReviewQueueWorkspace,
} from "./ReviewQueueScreen.types";

type Values = Record<InvoiceFieldId, string>;

const LABELS: Record<InvoiceFieldId, string> = {
  vendor: "Vendor",
  number: "Invoice number",
  date: "Invoice date",
  due: "Due date",
  po: "PO number",
  subtotal: "Subtotal",
  tax: "Tax",
  total: "Invoice total",
};

/** The eight invoice fields, in page order, with a confidence each (default 96). */
function invoiceFields(values: Values, confidence: Partial<Record<InvoiceFieldId, number>> = {}): ReviewQueueField[] {
  return (Object.keys(LABELS) as InvoiceFieldId[]).map((key) => ({
    id: key,
    label: LABELS[key],
    value: values[key],
    confidence: confidence[key] ?? 96,
    region: { ...INVOICE_BOX[key] },
  }));
}

const money = (amount: number) =>
  `$${(amount / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const toCents = (value: string) => Math.round(Number(value.replace(/[^0-9.]/g, "")) * 100);

/** Three lines that add up to the subtotal: half on one, about a third on two units, the rest on one. */
function threeLines(subtotal: string, descriptions: [string, string, string]): SampleInvoiceLine[] {
  const total = toCents(subtotal);
  const first = Math.round(total * 0.5);
  const unit = Math.round((total * 0.3) / 2);
  const third = total - first - unit * 2;
  return [
    { description: descriptions[0], quantity: 1, unitPrice: money(first), amount: money(first) },
    { description: descriptions[1], quantity: 2, unitPrice: money(unit), amount: money(unit * 2) },
    { description: descriptions[2], quantity: 1, unitPrice: money(third), amount: money(third) },
  ];
}

const BILL_TO = ["Northwind Traders", "Accounts payable", "500 Market Street", "San Francisco, CA 94105"];

type Sender = { initials: string; street: string; city: string };

/** The printed invoice for a sample item, as data for SampleInvoicePage. */
export function sampleInvoice(values: Values, sender: Sender, descriptions: [string, string, string]): SampleInvoice {
  const subtotal = toCents(values.subtotal);
  const rate = subtotal ? Math.round((toCents(values.tax) / subtotal) * 100) : 0;
  return {
    sender: { name: values.vendor, initials: sender.initials, lines: [sender.street, sender.city] },
    billTo: BILL_TO,
    number: values.number,
    date: values.date,
    due: values.due,
    po: values.po,
    lines: threeLines(values.subtotal, descriptions),
    subtotal: values.subtotal,
    taxLabel: `Tax (${rate}%)`,
    tax: values.tax,
    total: values.total,
    notes: `Thank you for your business. Please quote ${values.po} on all correspondence.`,
    terms: "Net 30. Pay by ACH or wire and quote the invoice number with your payment. Late payments accrue 1.5% a month.",
  };
}

type Base = Omit<ReviewQueueItem, "fields" | "document"> & { fileName: string };

/** One sample queue item: its fields and the printed page they were read from. */
function sampleItem(
  base: Base,
  values: Values,
  sender: Sender,
  descriptions: [string, string, string],
  confidence?: Partial<Record<InvoiceFieldId, number>>,
): ReviewQueueItem {
  const { fileName, ...rest } = base;
  const invoice = sampleInvoice(values, sender, descriptions);
  return {
    ...rest,
    document: { fileName, page: createElement(SampleInvoicePage, { invoice }) },
    fields: invoiceFields(values, confidence),
  };
}

/** Globex's invoice: the PO number on it does not exist (PO-7782 for PO-7728). */
export const SAMPLE_GLOBEX_VALUES: Values = {
  vendor: "Globex Corporation",
  number: "INV-7731",
  date: "Nov 26, 2026",
  due: "Dec 26, 2026",
  po: "PO-7782",
  subtotal: "$4,180.00",
  tax: "$334.40",
  total: "$4,514.40",
};
export const SAMPLE_GLOBEX_SENDER: Sender = { initials: "GC", street: "1200 Harbor Blvd", city: "Oakland, CA 94607" };
export const SAMPLE_GLOBEX_LINES: [string, string, string] = [
  "Warehouse racking, 12 bays",
  "Install crew, per day",
  "Freight and handling",
];

/** Example queue: 12 pending, 3 urgent, 5 assigned to you, 4 that pass the high-confidence bar. */
export const SAMPLE_REVIEW_ITEMS: ReviewQueueItem[] = [
  sampleItem(
    {
      id: "inv-20418",
      title: "Acme Corp · INV-20418",
      workflow: "AP intake",
      reason: "Over the $10,000 approval limit",
      priority: "high",
      timeLeft: "Overdue",
      due: "overdue",
      assignedToMe: true,
      runId: "run_8f2c41",
      receivedAt: "Today 08:52",
      fileName: "INV-20418.pdf",
      context: [
        { id: "h", kind: "history", text: "The last 6 invoices from Acme Corp posted without changes." },
        { id: "ai", kind: "ai", text: "The values match PO-7713. It waits because the total is over your limit." },
      ],
    },
    {
      vendor: "Acme Corp",
      number: "INV-20418",
      date: "Nov 24, 2026",
      due: "Dec 24, 2026",
      po: "PO-7713",
      subtotal: "$11,420.00",
      tax: "$913.60",
      total: "$12,333.60",
    },
    { initials: "AC", street: "88 Foundry Lane", city: "Austin, TX 78701" },
    ["Conveyor motor, 5 hp", "Drive belt kit", "On-site calibration"],
    { vendor: 99, date: 87, total: 98 },
  ),
  sampleItem(
    {
      id: "inv-7731",
      title: "Globex · INV-7731",
      workflow: "AP intake",
      reason: "PO not found",
      priority: "high",
      timeLeft: "12m left",
      due: "soon",
      assignedToMe: true,
      runId: "run_8f2c57",
      receivedAt: "Today 09:14",
      fileName: "Globex-INV-7731.pdf",
      issue: {
        title: "PO-7782 not found",
        body: "No open PO has that number. PO-7728 has the same vendor and amount; the 8 and 2 may be swapped.",
        fieldId: "po",
        fix: { label: "Use PO-7728", fieldId: "po", value: "PO-7728" },
        link: { label: "Open in NetSuite", href: "https://netsuite.example/po/7728" },
      },
      context: [
        { id: "h", kind: "history", text: "Globex sent 3 invoices this month; 1 had a PO typo, fixed by Dana." },
        { id: "ai", kind: "ai", text: "The PO digits are hard to read on the scan. Check the number before you post." },
      ],
    },
    SAMPLE_GLOBEX_VALUES,
    SAMPLE_GLOBEX_SENDER,
    SAMPLE_GLOBEX_LINES,
    { po: 61, date: 88, tax: 66 },
  ),
  sampleItem(
    {
      id: "inv-5520",
      title: "Initech · INV-5520",
      workflow: "AP intake",
      reason: "New bank details",
      priority: "medium",
      timeLeft: "48m left",
      due: "soon",
      runId: "run_8f2c60",
      receivedAt: "Today 09:20",
      fileName: "Initech-5520.pdf",
      context: [{ id: "ai", kind: "ai", text: "The remit-to account differs from the one on file. Confirm it with Initech." }],
    },
    {
      vendor: "Initech",
      number: "INV-5520",
      date: "Nov 27, 2026",
      due: "Dec 27, 2026",
      po: "PO-7690",
      subtotal: "$2,950.00",
      tax: "$236.00",
      total: "$3,186.00",
    },
    { initials: "IN", street: "4120 Freidrich Lane", city: "Austin, TX 78744" },
    ["Printer fleet service, Q4", "Toner cartridges, black", "Fuser replacement"],
    { vendor: 82 },
  ),
  sampleItem(
    {
      id: "inv-3318",
      title: "Umbrella · INV-3318",
      workflow: "AP intake",
      reason: "Spot check",
      priority: "low",
      timeLeft: "3h left",
      due: "ok",
      assignedToMe: true,
      runId: "run_8f2c62",
      receivedAt: "Today 09:31",
      fileName: "UMB-3318.pdf",
      context: [{ id: "ai", kind: "ai", text: "Picked at random for a spot check. Every value matches the PO." }],
    },
    {
      vendor: "Umbrella Supply",
      number: "INV-3318",
      date: "Nov 27, 2026",
      due: "Dec 27, 2026",
      po: "PO-7701",
      subtotal: "$640.00",
      tax: "$51.20",
      total: "$691.20",
    },
    { initials: "US", street: "17 Raccoon Way", city: "Denver, CO 80202" },
    ["Nitrile gloves, case of 10", "Safety glasses", "First-aid refill kit"],
  ),
  sampleItem(
    {
      id: "inv-9042",
      title: "Hooli · INV-9042",
      workflow: "AP intake",
      reason: "Spot check",
      priority: "low",
      timeLeft: "4h left",
      due: "ok",
      runId: "run_8f2c66",
      receivedAt: "Today 09:40",
      fileName: "hooli-9042.pdf",
    },
    {
      vendor: "Hooli",
      number: "INV-9042",
      date: "Nov 28, 2026",
      due: "Dec 28, 2026",
      po: "PO-7704",
      subtotal: "$1,200.00",
      tax: "$96.00",
      total: "$1,296.00",
    },
    { initials: "HO", street: "1 Hooli Way", city: "Palo Alto, CA 94301" },
    ["Video seats, monthly", "Extra storage, 1 TB", "Admin support plan"],
  ),
  sampleItem(
    {
      id: "inv-1187",
      title: "Stark Logistics · INV-1187",
      workflow: "Freight bills",
      reason: "Fuel surcharge changed",
      priority: "medium",
      timeLeft: "5h left",
      due: "ok",
      assignedToMe: true,
      runId: "run_8f2c71",
      receivedAt: "Today 10:02",
      fileName: "SL-1187.pdf",
    },
    {
      vendor: "Stark Logistics",
      number: "INV-1187",
      date: "Nov 28, 2026",
      due: "Dec 12, 2026",
      po: "PO-7699",
      subtotal: "$3,410.00",
      tax: "$0.00",
      total: "$3,410.00",
    },
    { initials: "SL", street: "9 Pier Road", city: "Long Beach, CA 90802" },
    ["Linehaul, Oakland to Reno", "Pallet handling", "Fuel surcharge"],
    { subtotal: 84, total: 86 },
  ),
  sampleItem(
    {
      id: "inv-6604",
      title: "Wayne Office · INV-6604",
      workflow: "AP intake",
      reason: "Spot check",
      priority: "low",
      timeLeft: "6h left",
      due: "ok",
      runId: "run_8f2c74",
      receivedAt: "Today 10:11",
      fileName: "WO-6604.pdf",
    },
    {
      vendor: "Wayne Office Supply",
      number: "INV-6604",
      date: "Nov 28, 2026",
      due: "Dec 28, 2026",
      po: "PO-7706",
      subtotal: "$412.50",
      tax: "$33.00",
      total: "$445.50",
    },
    { initials: "WO", street: "1007 Mountain Drive", city: "Newark, NJ 07102" },
    ["Copy paper, 10 reams", "Desk organisers", "Whiteboard markers"],
  ),
  sampleItem(
    {
      id: "inv-2290",
      title: "Soylent · INV-2290",
      workflow: "AP intake",
      reason: "Spot check",
      priority: "low",
      timeLeft: "7h left",
      due: "ok",
      runId: "run_8f2c79",
      receivedAt: "Today 10:26",
      fileName: "soylent-2290.pdf",
    },
    {
      vendor: "Soylent",
      number: "INV-2290",
      date: "Nov 28, 2026",
      due: "Dec 28, 2026",
      po: "PO-7708",
      subtotal: "$980.00",
      tax: "$78.40",
      total: "$1,058.40",
    },
    { initials: "SO", street: "300 Green Street", city: "Los Angeles, CA 90012" },
    ["Break-room drinks, 40 cases", "Snack boxes", "Delivery"],
  ),
  sampleItem(
    {
      id: "inv-8815",
      title: "Vandelay · INV-8815",
      workflow: "Import duties",
      reason: "Tax line unreadable",
      priority: "medium",
      timeLeft: "1d left",
      due: "ok",
      assignedToMe: true,
      runId: "run_8f2c83",
      receivedAt: "Today 10:40",
      fileName: "VI-8815.pdf",
    },
    {
      vendor: "Vandelay Industries",
      number: "INV-8815",
      date: "Nov 29, 2026",
      due: "Dec 29, 2026",
      po: "PO-7711",
      subtotal: "$6,200.00",
      tax: "$496.00",
      total: "$6,696.00",
    },
    { initials: "VI", street: "129 West 81st Street", city: "New York, NY 10024" },
    ["Latex sheeting, 40 rolls", "Customs brokerage", "Port storage, 6 days"],
    { tax: 66 },
  ),
  sampleItem(
    {
      id: "inv-4471",
      title: "Pied Piper · INV-4471",
      workflow: "SaaS renewals",
      reason: "Seat count went up",
      priority: "medium",
      timeLeft: "1d left",
      due: "ok",
      runId: "run_8f2c88",
      receivedAt: "Today 11:05",
      fileName: "PP-4471.pdf",
    },
    {
      vendor: "Pied Piper",
      number: "INV-4471",
      date: "Nov 29, 2026",
      due: "Dec 29, 2026",
      po: "PO-7714",
      subtotal: "$1,800.00",
      tax: "$144.00",
      total: "$1,944.00",
    },
    { initials: "PP", street: "5230 Newell Road", city: "Palo Alto, CA 94303" },
    ["Compression plan, annual", "Added seats", "Priority support"],
    { subtotal: 89 },
  ),
  sampleItem(
    {
      id: "inv-3005",
      title: "Massive Dynamic · INV-3005",
      workflow: "AP intake",
      reason: "Duplicate of INV-2998?",
      priority: "medium",
      timeLeft: "2d left",
      due: "ok",
      runId: "run_8f2c90",
      receivedAt: "Today 11:12",
      fileName: "MD-3005.pdf",
    },
    {
      vendor: "Massive Dynamic",
      number: "INV-3005",
      date: "Nov 29, 2026",
      due: "Dec 29, 2026",
      po: "PO-7680",
      subtotal: "$2,240.00",
      tax: "$179.20",
      total: "$2,419.20",
    },
    { initials: "MD", street: "60 Park Row", city: "New York, NY 10038" },
    ["Lab analysis, batch 14", "Sample courier", "Report review"],
    { number: 72 },
  ),
  sampleItem(
    {
      id: "inv-7120",
      title: "Cyberdyne · INV-7120",
      workflow: "AP intake",
      reason: "Unit price above contract",
      priority: "low",
      timeLeft: "3d left",
      due: "ok",
      runId: "run_8f2c95",
      receivedAt: "Today 11:30",
      fileName: "CYB-7120.pdf",
    },
    {
      vendor: "Cyberdyne Systems",
      number: "INV-7120",
      date: "Nov 29, 2026",
      due: "Jan 13, 2027",
      po: "PO-7716",
      subtotal: "$8,750.00",
      tax: "$700.00",
      total: "$9,450.00",
    },
    { initials: "CS", street: "18144 El Camino Real", city: "Sunnyvale, CA 94087" },
    ["Servo controllers, 10", "Firmware licence", "Integration hours"],
    { subtotal: 81 },
  ),
];

export const SAMPLE_REVIEW_PEOPLE: ReviewQueuePerson[] = [
  { id: "dana", name: "Dana Whit", initials: "DW", open: 3, availability: "online" },
  { id: "sam", name: "Sam Okafor", initials: "SO", open: 7, availability: "online" },
  { id: "lee", name: "Lee Park", initials: "LP", open: 2, availability: "away" },
  { id: "rio", name: "Rio Santos", initials: "RS", open: 0, availability: "offline" },
];

export const SAMPLE_REVIEW_MEDIAN = "1m 42s";
export const SAMPLE_REVIEW_WORKSPACE: ReviewQueueWorkspace = { name: "Northwind" };
export const SAMPLE_REVIEW_USER: ReviewQueueUser = { name: "Alex Morgan", email: "alex@northwind.example" };
