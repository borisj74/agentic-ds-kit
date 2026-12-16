"use client";

import { useState } from "react";
import { AskData } from "agentic-ds-kit";
import styles from "./BlockDemo.module.css";
import {
  ASK_DATA_FILTERS,
  ASK_DATA_LEAD,
  ASK_DATA_QUERY,
  ASK_DATA_QUESTION,
  ASK_DATA_ROWS,
  ASK_DATA_STEPS,
  formatUsd,
} from "@/lib/blocks/ask-data.sample";

/**
 * AskData with November's credit notes by reason. Save to board, Share link and Ask a follow-up
 * say what they did in a status line; removing the context Tag clears it.
 */
export function AskDataDemo() {
  const [hasContext, setHasContext] = useState(true);
  const [saved, setSaved] = useState(false);
  const [note, setNote] = useState("");

  return (
    <>
      <AskData
        title="Ask billing data"
        status="Reads Stripe and QuickBooks"
        menuItems={[
          { label: "Export CSV", onSelect: () => setNote("Exported as CSV") },
          { label: "Clear thread", onSelect: () => setNote("Thread cleared") },
        ]}
        question={ASK_DATA_QUESTION}
        steps={ASK_DATA_STEPS}
        lead={ASK_DATA_LEAD}
        answer={{
          eyebrow: "Answer",
          title: "Credits issued in November, by reason",
          meta: "09:14",
          figure: "$18,420",
          figureNote: "61 credit notes · up 32% from $13,950 in October",
          rows: ASK_DATA_ROWS,
          rowsLabel: "Credits by reason",
          valueFormatter: formatUsd,
          total: { label: "4 reasons add up to the total", value: 18420 },
          method: {
            heading: "How this was worked out",
            text: "The agent read 61 credit notes from `stripe.credit_notes`, kept the ones that match the filters, then added them up by reason.",
            filtersLabel: "Filters",
            filters: ASK_DATA_FILTERS,
            query: { title: "Query", language: "SQL", code: ASK_DATA_QUERY },
          },
          source: "Stripe · synced 09:12 · 61 of 61 notes read",
          askLabel: "Ask a follow-up",
          onAsk: () => setNote("Ask a follow-up in the box below"),
          actions: [
            { label: "Share link", appearance: "outline", mode: "neutral", iconStart: "Link", onClick: () => setNote("Link copied") },
            {
              label: saved ? "Saved to board" : "Save to board",
              appearance: "solid",
              mode: "primary",
              iconStart: "Bookmark",
              onClick: () => {
                setSaved(true);
                setNote("Saved to board");
              },
            },
          ],
        }}
        context={hasContext ? { label: "Credit notes · November 2026", onRemove: () => setHasContext(false) } : undefined}
        placeholder="Ask a follow-up about credit notes"
        onSend={(text) => setNote(`Asked: ${text}`)}
      />
      <p role="status" className={styles.srOnly}>
        {note}
      </p>
    </>
  );
}
