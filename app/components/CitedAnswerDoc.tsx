"use client";

import { CitedAnswer } from "agentic-ds-kit";
import type { Citation } from "agentic-ds-kit";
import { AgentDocFrame } from "./AgentDocFrame";
import agentDoc from "./AgentDoc.module.css";

const TEXT = "Store invoice totals as integer cents and round half-even[1]. Floats are not allowed for money[2], which is why the test expects 107.10[3].";
const CITES: Citation[] = [
  { id: "1", title: "Billing API · Rounding rules", href: "https://docs.example.com/billing/rounding", origin: "docs.example.com/billing/rounding", snippet: "Totals are stored in integer cents and rounded half-even." },
  { id: "2", title: "RFC 017 · Money types", href: "https://notes.example.com/rfc-017", origin: "notes.example.com/rfc-017", snippet: "Floats are not allowed for currency values." },
  { id: "3", title: "invoice.test.ts", origin: "repo · src/billing", snippet: "expects 107.10 for subtotal 99.17 at 8% tax" },
];
// Hover demo: five citations across four sites. Two sites have icons (local files), the rest show a letter tile.
const HOVER_TEXT =
  "Refunds on annual plans are prorated by the day[1], and the refund goes back to the original card within 5–10 business days[2]. Tax is refunded with the line it was charged on[3], so a partial refund recalculates it[4]. Credits issued instead of refunds never expire[5].";
const HOVER_CITES: Citation[] = [
  {
    id: "1",
    title: "Refunds · Annual plans",
    href: "https://docs.example.com/billing/refunds",
    origin: "docs.example.com/billing/refunds",
    favicon: "/brand/favicon-32.svg",
    snippet: "When an annual plan is cancelled early, the unused part is prorated by the day and refunded.",
    highlight: "prorated by the day",
  },
  {
    id: "2",
    title: "Card refunds and settlement",
    href: "https://help.payments.example/card-refunds",
    origin: "help.payments.example/card-refunds",
    favicon: "/globe.svg",
    snippet: "Refunds return to the original payment method. Most banks post them within 5–10 business days.",
    highlight: "within 5–10 business days",
  },
  {
    id: "3",
    title: "Tax on refunds",
    href: "https://docs.example.com/billing/tax#refunds",
    origin: "docs.example.com/billing/tax",
    favicon: "/brand/favicon-32.svg",
    snippet: "Tax is refunded together with the invoice line it was charged on, never as a separate line.",
    highlight: "refunded together with the invoice line it was charged on",
  },
  {
    id: "4",
    title: "refund.ts · recalcTax()",
    origin: "repo · src/billing/refund.ts",
    snippet: "A partial refund calls recalcTax() on the remaining amount before the credit note is issued.",
    highlight: "calls recalcTax() on the remaining amount",
  },
  {
    id: "5",
    title: "Credits policy, 2026",
    href: "https://notes.example.com/policy/credits",
    origin: "notes.example.com/policy/credits",
    snippet: "Account credits issued in place of a refund do not expire and apply to the next invoice first.",
    highlight: "do not expire",
  },
];
const noop = () => {};

export function CitedAnswerDoc() {
  return (
    <AgentDocFrame
      id="citedanswer"
      name="CitedAnswer"
      lede="An assistant reply with its sources. Not Chat. Not LinkList."
      summary="Hover or focus a mark to read the passage it came from. Click it, or the pill, to open the sources."
      preview={<CitedAnswer author="Billing agent" time="14:02" content={HOVER_TEXT} citations={HOVER_CITES} />}
      usage="CitedAnswer is one reply; Chat stays the thread shell. Each mark is a button: hover or focus shows a card with the site, title and passage, the cited words marked; Enter or Space toggles it and Escape closes it. On touch the first tap pins the card and the second opens the list. The sources fold into one pill with the sites' icons, and a mark and its row glow together. A source that went missing says so instead of disappearing."
      code={`<CitedAnswer
  time="14:02"
  content="Store invoice totals as integer cents[1]. Floats are not allowed for money[2]."
  citations={citations}
/>`}
      variants={[
        {
          title: "Citation hover card and source stack",
          about: "Five citations from four sites. Hover a mark for its passage; the pill's icons fan out on hover and the list unfolds with its rows in turn. highlight marks the cited words, favicon sets the site icon (else a letter tile).",
          code: `<CitedAnswer
  content="Refunds on annual plans are prorated by the day[1]…"
  citations={[{
    id: "1",
    title: "Refunds · Annual plans",
    href: "https://docs.example.com/billing/refunds",
    origin: "docs.example.com/billing/refunds",
    favicon: "/favicon.svg",
    snippet: "…the unused part is prorated by the day and refunded.",
    highlight: "prorated by the day",
  }, …]}
/>`,
          render: <CitedAnswer author="Billing agent" time="14:02" content={HOVER_TEXT} citations={HOVER_CITES} openSources />,
        },
        {
          title: "With citations — sources collapsed",
          about: "The sources pill says how many were used (KitLabels sourceCount).",
          code: `<CitedAnswer time="14:02" content="…[1] …[2] …[3]" citations={citations} />`,
          render: <CitedAnswer time="14:02" content={TEXT} citations={CITES} />,
        },
        {
          title: "Sources expanded",
          about: "openSources shows the list: number, title (linked when it has href), origin and a snippet.",
          code: `<CitedAnswer … openSources />`,
          render: <CitedAnswer time="14:02" content={TEXT} citations={CITES} openSources />,
        },
        {
          title: "One source",
          about: "The toggle reads 1 source.",
          code: `<CitedAnswer content="Use half-even rounding for invoice totals[1]." citations={[billingApi]} openSources />`,
          render: <CitedAnswer time="14:02" content="Use half-even rounding for invoice totals[1]." citations={[CITES[0]]} openSources />,
        },
        {
          title: "Missing source",
          about: "The mark reads [n] missing, the toggle counts it, and the list opens on first render with the reason.",
          code: `<CitedAnswer … citations={[…, { id: "3", title: "Northwind contract, grace period", missing: true, missingReason: "Moved or removed after this answer. Don't charge the late fee until it's checked." }]} />`,
          render: (
            <CitedAnswer
              author="Billing agent"
              time="14:02"
              content="Northwind's overdue balance is $2,400, all on INV-1842[1]. Two reminders went out[2]. Their contract allows a 10-day grace period, so a late fee applies from 14 November[3]."
              citations={[
                { id: "1", title: "INV-1842 · Northwind Traders", href: "https://app.example.com/invoices/INV-1842", origin: "app.example.com/invoices/INV-1842" },
                { id: "2", title: "Dunning log · Northwind", snippet: "Reminders sent 7 Nov and 12 Nov." },
                { id: "3", title: "Northwind contract, grace period", missing: true, missingReason: "Moved or removed after this answer. Don't charge the late fee until it's checked." },
              ]}
            />
          ),
        },
        {
          title: "No sources",
          about: "citations={[]} shows emptyText under the answer. Pass emptyText=\"\" to hide it.",
          code: `<CitedAnswer content="…" citations={[]} emptyText="No sources. This is the agent's estimate; check before you act on it." />`,
          render: (
            <CitedAnswer
              author="Billing agent"
              time="14:05"
              content="Northwind usually pays within 12 days of a second reminder, so INV-1842 should clear by 24 November."
              citations={[]}
              emptyText="No sources. This is the agent's estimate; check before you act on it."
            />
          ),
        },
        {
          title: "Loading and error",
          about: "loading uses ShimmerText; error offers Retry.",
          code: `<CitedAnswer content="" citations={[]} loading loadingText="Reading 3 sources…" />
<CitedAnswer content="" citations={[]} error="The answer stopped before it finished." onRetry={retry} />`,
          render: (
            <div className={agentDoc.stack}>
              <CitedAnswer time="14:02" content="" citations={[]} loading loadingText="Reading 3 sources…" />
              <CitedAnswer time="14:02" content="" citations={[]} error="The answer stopped before it finished." onRetry={noop} />
            </div>
          ),
        },
      ]}
    />
  );
}
