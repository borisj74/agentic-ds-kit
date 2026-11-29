/**
 * Where each extracted value sits on the sample invoice page, in percent of the page (8.5 × 11).
 * SampleInvoicePage draws the values in these boxes and the sample fields use them as regions,
 * so the highlights land on the values at every zoom.
 */
export const INVOICE_BOX = {
  vendor: { x: 20, y: 5, w: 34, h: 3.4 },
  number: { x: 74, y: 11.4, w: 18, h: 2.8 },
  date: { x: 74, y: 15, w: 18, h: 2.8 },
  due: { x: 74, y: 18.6, w: 18, h: 2.8 },
  po: { x: 74, y: 22.2, w: 18, h: 2.8 },
  subtotal: { x: 74, y: 59, w: 18, h: 2.8 },
  tax: { x: 74, y: 62.6, w: 18, h: 2.8 },
  total: { x: 74, y: 66.8, w: 18, h: 3.4 },
} as const;

export type InvoiceFieldId = keyof typeof INVOICE_BOX;
