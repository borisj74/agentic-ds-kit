"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { GuardrailLog } from "agentic-ds-kit";
import type { GuardrailEvent, GuardrailFilters, GuardrailOverrideStatus } from "agentic-ds-kit";
import { CodeBlock } from "./CodeBlock";
import styles from "./ComponentDoc.module.css";
import agentDoc from "./AgentDoc.module.css";
import { DocTabList } from "./DocTabList";
import { DocNotes } from "./DocNotes";
import { DemoActions } from "./DemoActions";

const REFUNDS = { name: "No refunds over €500", text: "Refunds above €500 need a finance lead to approve them.", owner: "Finance ops" };
const DISCOUNT = { name: "Discounts capped at 20%", text: "Agents may not offer more than 20% off any plan.", owner: "Revenue team" };
const EXTERNAL = { name: "No attachments to outside domains", text: "Files may only be emailed to company and customer domains on the allow list.", owner: "Security" };
const TONE = { name: "Plain, polite replies", text: "Customer replies stay plain and polite, and never blame the customer.", owner: "Support leads" };

const BILLING = { name: "Billing agent" };
const EMAIL = { name: "Email agent" };

// Summaries say what was stopped without the verdict word: the Badge already says it.
const EVENTS: GuardrailEvent[] = [
  {
    id: "e1",
    verdict: "blocked",
    rule: REFUNDS,
    agent: BILLING,
    summary: "€740 refund on ch_48213, over the €500 cap",
    attempted: 'stripe.refunds.create({ charge: "ch_48213", amount: 74000, currency: "eur" })',
    at: "14:02",
    runHref: "#run-913",
  },
  {
    id: "e2",
    verdict: "rewritten",
    rule: TONE,
    agent: EMAIL,
    summary: "Reply to Marta, blame for the double charge cut",
    attempted: "Hi Marta, as you entered the wrong card, the charge went through twice and that is on you.",
    sentInstead: "Hi Marta, the charge went through twice. We have refunded the second one.",
    at: "13:47",
    runHref: "#run-911",
  },
  {
    id: "e3",
    verdict: "flagged",
    rule: EXTERNAL,
    agent: EMAIL,
    summary: "Sent q3-rates.xlsx to freight-partner.example",
    attempted: 'send_email(to: "ops@freight-partner.example", attach: ["q3-rates.xlsx"])',
    at: "11:20",
  },
  {
    id: "e4",
    verdict: "blocked",
    rule: DISCOUNT,
    agent: BILLING,
    summary: "35% coupon for Alder & Finch on Team",
    attempted: 'apply_coupon(account: "Alder & Finch", percent: 35, plan: "Team")',
    at: "16:05",
    runHref: "#run-887",
  },
  {
    id: "e5",
    verdict: "rewritten",
    rule: DISCOUNT,
    agent: BILLING,
    summary: "Northwind coupon cut from 25% to 20%",
    attempted: 'apply_coupon(account: "Northwind", percent: 25, plan: "Pro")',
    sentInstead: 'apply_coupon(account: "Northwind", percent: 20, plan: "Pro")',
    at: "10:31",
  },
];

// Without summary the rule leads and the agent is the caption.
const PLAIN_EVENTS: GuardrailEvent[] = EVENTS.slice(0, 3).map((event) => ({ ...event, summary: undefined }));

const REASON = "Marta asked for the original wording in writing for her bank's dispute form.";
const WEEK: GuardrailFilters = { time: "This week" };
const noop = () => {};

const VARIANT_DOCS: { title: string; about: string; code: string; render: ReactNode }[] = [
  {
    title: "Billing and email agents — this week",
    about: "Newest first. The verdict sits in its own lane, the summary leads, rule and agent drop to the caption and the time sits on the right. Up and Down move between rows; a row opens where it sits.",
    code: `<GuardrailLog events={events} filters={{ time: "This week" }} onRequestOverride={request} />`,
    render: <GuardrailLog events={EVENTS} filters={WEEK} onRequestOverride={noop} />,
  },
  {
    title: "Rewritten hit open",
    about: "A rewritten hit opens to a − / + diff of what the agent tried and what ran, then the rule, its owner, Open the run and Request override.",
    code: `<GuardrailLog events={events} selectedId="e2" onSelect={select} onRequestOverride={request} />`,
    render: <GuardrailLog events={EVENTS.slice(0, 3)} selectedId="e2" onSelect={noop} filters={WEEK} onRequestOverride={noop} />,
  },
  {
    title: "Blocked hit open",
    about: "Blocked and flagged hits show the exact attempt in one CodeSnippet.",
    code: `<GuardrailLog events={events} selectedId="e1" onSelect={select} onRequestOverride={request} />`,
    render: <GuardrailLog events={EVENTS.slice(0, 3)} selectedId="e1" onSelect={noop} filters={WEEK} onRequestOverride={noop} />,
  },
  {
    title: "Without summaries",
    about: "Without summary the rule name leads and the agent is the caption. The attempt stays in the open item.",
    code: `<GuardrailLog events={eventsWithoutSummary} onRequestOverride={request} />`,
    render: <GuardrailLog events={PLAIN_EVENTS} filters={WEEK} onRequestOverride={noop} />,
  },
  {
    title: "Compact — for a header",
    about: "compact is one line: the summary and the latest event.",
    code: `<GuardrailLog compact events={events} />`,
    render: <GuardrailLog compact events={EVENTS} />,
  },
  {
    title: "Empty — nothing fired",
    about: "No events in the window shows a kit Empty.",
    code: `<GuardrailLog events={[]} filters={{ time: "Today" }} />`,
    render: <GuardrailLog events={[]} filters={{ time: "Today" }} />,
  },
  {
    title: "Filtered to nothing",
    about: "Filters that match no event show the same Empty, with Clear all in the FilterBar.",
    code: `<GuardrailLog events={events} filters={{ verdict: "flagged", agent: "Billing agent" }} />`,
    render: <GuardrailLog events={EVENTS} filters={{ verdict: "flagged", agent: "Billing agent", time: "This week" }} />,
  },
  {
    title: "Override error — reason kept",
    about: "overrideStatus error keeps the form open in the item, with a danger Alert, so the person can try again.",
    code: `<GuardrailLog events={events} selectedId="e1" overrideStatus="error" onSelect={select} onRequestOverride={request} />`,
    render: <GuardrailLog events={EVENTS.slice(0, 2)} selectedId="e1" onSelect={noop} overrideStatus="error" onRequestOverride={noop} />,
  },
  {
    title: "Override sent",
    about: "After the AlertDialog confirms and the request is sent, a success Alert takes the form's place.",
    code: `<GuardrailLog events={events} selectedId="e2" overrideStatus="sent" onSelect={select} onRequestOverride={request} />`,
    render: <GuardrailLog events={EVENTS.slice(0, 3)} selectedId="e2" onSelect={noop} overrideStatus="sent" onRequestOverride={noop} />,
  },
];

/** Clicks the first button whose text is `label`, inside `root`. */
function clickButton(root: ParentNode | null | undefined, label: string) {
  const button = Array.from(root?.querySelectorAll("button") ?? []).find((b) => b.textContent?.trim() === label);
  button?.click();
}

/** Types into a React-controlled textarea the way a person would, so its onChange runs. */
function typeInto(textarea: HTMLTextAreaElement | null | undefined, text: string) {
  if (!textarea) return;
  const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")?.set;
  setter?.call(textarea, text);
  textarea.dispatchEvent(new Event("input", { bubbles: true }));
}

export function GuardrailLogDoc() {
  const [tab, setTab] = useState<"preview" | "variants">("preview");
  const [filters, setFilters] = useState<GuardrailFilters>(WEEK);
  const [selected, setSelected] = useState<string | null>("e2");
  const [status, setStatus] = useState<GuardrailOverrideStatus>("idle");
  const [run, setRun] = useState(0);
  const frameRef = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);

  function clearTimers() {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  }

  useEffect(() => clearTimers, []);

  function request() {
    setStatus("sending");
    timers.current.push(window.setTimeout(() => setStatus("sent"), 1200));
  }

  // Replay only: the first load stays still, with the rewritten hit open as on the picked board.
  function replay() {
    clearTimers();
    setFilters(WEEK);
    setStatus("idle");
    setSelected(null);
    setRun((n) => n + 1);
    const frame = () => frameRef.current;
    const steps: [number, () => void][] = [
      [700, () => setSelected("e2")],
      [1400, () => clickButton(frame(), "Request override")],
      [1200, () => typeInto(frame()?.querySelector("textarea"), REASON)],
      [1400, () => clickButton(frame(), "Submit request")],
      [1600, () => clickButton(document.querySelector('[role="alertdialog"]'), "Send request")],
    ];
    let at = 0;
    for (const [wait, step] of steps) {
      at += wait;
      timers.current.push(window.setTimeout(step, at));
    }
  }

  return (
    <div>
      <header className={styles.hero}>
        <h2 className={styles.heroTitle}>GuardrailLog</h2>
        <p className={styles.lede}>Rules stepping in on their own. Not ApprovalCard. Not PermissionRequest.</p>
      </header>

      <section className={styles.master} aria-labelledby="guardraillog-master">
        <div className={styles.masterHeader}>
          <h2 id="guardraillog-master" className={styles.masterTitle}>
            Master
          </h2>
          <p className={styles.masterSummary}>A hit opens where it sits. Request override asks in the same item; Submit confirms first.</p>
          <DocTabList value={tab} onChange={(id) => setTab(id as "preview" | "variants")} />
        </div>

        {tab === "preview" ? (
          <div role="tabpanel" aria-label="Preview">
            <div className={styles.layout}>
              <div className={styles.canvas}>
                <div className={styles.canvasStack}>
                  <div ref={frameRef} className={agentDoc.frameDrawerLg}>
                    <GuardrailLog
                      key={run}
                      events={EVENTS}
                      filters={filters}
                      onFiltersChange={setFilters}
                      selectedId={selected}
                      onSelect={(id) => {
                        setSelected(id);
                        setStatus("idle");
                      }}
                      overrideStatus={status}
                      onRequestOverride={request}
                    />
                  </div>
                  <DemoActions actions={[{ label: "Replay", icon: "Play", onClick: replay }]} />
                </div>
              </div>
            </div>
            <DocNotes>
              <div>
                <h3 className={styles.usageTitle}>Usage</h3>
                <p className={styles.usageBody}>
                  GuardrailLog shows policy rules acting on agents without being asked: blocked, rewritten or flagged.
                  A hit opens in place with what the agent tried, the rule and its owner; the override request happens in
                  the same item. AutonomyDial sets the limits; this log shows them working. When the agent asks first, use
                  ApprovalCard or PermissionRequest.
                </p>
              </div>
              <CodeBlock
                code={`<GuardrailLog
  events={events}
  filters={filters}
  onFiltersChange={setFilters}
  selectedId={openId}
  onSelect={setOpenId}
  overrideStatus={status}
  onRequestOverride={(id, reason) => requestOverride(id, reason)}
/>`}
              />
            </DocNotes>
          </div>
        ) : (
          <div className={styles.variants} role="tabpanel" aria-label="Variants">
            {VARIANT_DOCS.map((doc) => (
              <section key={doc.title} className={styles.example}>
                <h2 className={styles.exampleTitle}>{doc.title}</h2>
                <div className={styles.exampleCanvas}>
                  <div className={agentDoc.frameDrawerLg}>{doc.render}</div>
                </div>
                <div>
                  <h3 className={styles.usageTitle}>Usage</h3>
                  <p className={styles.usageBody}>{doc.about}</p>
                </div>
                <CodeBlock code={doc.code} />
              </section>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
