"use client";

import { useState } from "react";
import { AutonomyDial, Collapsible, type AutonomyStop } from "agentic-ds-kit";
import { AgentDocFrame } from "./AgentDocFrame";
import styles from "./ComponentDoc.module.css";

const APPLIES = "Research agent · acme/ledger";

/** An example options set: the same four steps in billing words, with a money limit. Not the default. */
const BILLING_STOPS: AutonomyStop[] = [
  { id: "ask", label: "Ask every time", icon: "Hand", description: "Drafts each reminder and waits for your OK before it sends." },
  { id: "remind", label: "Reminders only", icon: "Mail", description: "Sends payment reminders on its own. Asks before any refund or write-off." },
  {
    id: "refunds",
    label: "Refunds up to $500",
    icon: "Shield",
    description: "Sends reminders and refunds up to $500 on its own. Asks before larger refunds, write-offs, or a phone call.",
  },
  { id: "report", label: "Act, then report", icon: "Bell", description: "Does everything it is allowed to, then posts a summary of each action." },
];

export function AutonomyDialDoc() {
  const [value, setValue] = useState("risk");
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<string | undefined>(undefined);

  function change(next: string) {
    setValue(next);
    setSaving(true);
    window.setTimeout(() => {
      setSaving(false);
      setSavedAt(new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }));
    }, 900);
  }

  return (
    <AgentDocFrame
      id="autonomydial"
      name="AutonomyDial"
      lede="How far an agent may go without asking. Not Slider. Not Switch."
      summary="Pick a stop with the arrow keys or a click. It saves on change; the stop's promise reads below the scale."
      preview={
        <AutonomyDial
          className={styles.frameMd}
          value={value}
          onValueChange={change}
          saving={saving}
          savedAt={savedAt}
          appliesTo={APPLIES}
        />
      }
      usage="AutonomyDial sets how much an agent does before asking. It saves on change, so the view keeps its one primary Button for something else. Built on SegmentedControl."
      code={`<AutonomyDial
  value={level}
  onValueChange={setLevel}
  appliesTo="${APPLIES}"
  saving={saving}
  savedAt={savedAt}
/>`}
      variants={[
        {
          title: "Stop 1 — Ask always",
          about: "The most oversight: every tool call waits for an OK.",
          code: `<AutonomyDial value="ask" appliesTo="…" />`,
          render: <AutonomyDial className={styles.frameMd} value="ask" appliesTo={APPLIES} />,
        },
        {
          title: "Stop 2 — Ask on high risk (default)",
          about: "defaultValue marks the default stop with a quiet Default on the meta line.",
          code: `<AutonomyDial value="risk" appliesTo="…" />`,
          render: <AutonomyDial className={styles.frameMd} value="risk" appliesTo={APPLIES} />,
        },
        {
          title: "Stop 3 — Act and tell me",
          about: "Acts, then reports what it did after each step.",
          code: `<AutonomyDial value="tell" appliesTo="…" />`,
          render: <AutonomyDial className={styles.frameMd} value="tell" appliesTo={APPLIES} />,
        },
        {
          title: "Stop 4 — Act until I stop",
          about: "The most autonomy: the run goes to the end unless stopped.",
          code: `<AutonomyDial value="run" appliesTo="…" />`,
          render: <AutonomyDial className={styles.frameMd} value="run" appliesTo={APPLIES} />,
        },
        {
          title: "Disabled — locked by policy",
          about: "disabled with disabledReason dims the track; the lock and the reason take the meta line.",
          code: `<AutonomyDial value="risk" disabled disabledReason="Set by workspace policy" />`,
          render: <AutonomyDial className={styles.frameMd} value="risk" appliesTo={APPLIES} disabled disabledReason="Set by workspace policy" />,
        },
        {
          title: "Saved — with the time",
          about: "savedAt shows when the stop was saved, as \"Saved 14:01\" on the meta line.",
          code: `<AutonomyDial value="risk" savedAt="14:01" />`,
          render: <AutonomyDial className={styles.frameMd} value="risk" appliesTo={APPLIES} savedAt="14:01" />,
        },
        {
          title: "Your own stops — billing words, narrow column",
          about:
            "options takes your own four stops, here billing words with a money limit. Under 480 of its own width the stops stack as rows; the selected row gets a check and the ends stay named, above and below.",
          code: `<AutonomyDial options={billingStops} value="refunds" defaultValue="remind" appliesTo="Dunning agent" savedAt="14:01" />`,
          render: (
            <div className={styles.frameSm}>
              <AutonomyDial options={BILLING_STOPS} value="refunds" defaultValue="remind" appliesTo="Dunning agent" savedAt="14:01" />
            </div>
          ),
        },
        {
          title: "Loading — saving a new stop",
          about: "saving shows a spinner and Saving… on the meta line.",
          code: `<AutonomyDial value="tell" saving />`,
          render: <AutonomyDial className={styles.frameMd} value="tell" appliesTo={APPLIES} saving />,
        },
        {
          title: "Flush — inside another frame",
          about:
            "surface=\"flush\" drops the dial's own border, background and padding so it sits inside a Collapsible or Card without a box in a box. Never use flush on its own.",
          code: `<Collapsible trigger="Limits and access" defaultOpen>
  <AutonomyDial surface="flush" size="sm" label="Check-in level" />
</Collapsible>`,
          render: (
            <div className={styles.frameMd}>
              <Collapsible trigger="Limits and access" defaultOpen>
                <AutonomyDial surface="flush" size="sm" label="Check-in level" />
              </Collapsible>
            </div>
          ),
        },
      ]}
    />
  );
}
