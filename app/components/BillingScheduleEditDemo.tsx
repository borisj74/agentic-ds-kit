"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  AlertDialog,
  BillingSchedule,
  Button,
  CurrencyInput,
  DatePicker,
  Drawer,
  Field,
  RadioGroup,
  type Charge,
} from "agentic-ds-kit";

/** Example data: two scheduled charges (one a split fee) and billed history. */
const START: Charge[] = [
  { id: "dec", date: "2026-12-01", label: "Pro plan · monthly", amount: "$480.00", value: 480, status: "scheduled", invoice: "INV-0118" },
  {
    id: "setup-2",
    date: "2026-12-15",
    label: "Onboarding fee · part 2 of 3",
    amount: "$150.00",
    value: 150,
    status: "scheduled",
    splitLabel: "This and part 3 on 15 Jan 2027",
  },
  { id: "nov", date: "2026-11-01", label: "Pro plan · monthly", amount: "$480.00", status: "paid", invoice: "INV-0117" },
  { id: "seat", date: "2026-10-18", label: "Seat added", amount: "$22.40", status: "paid", invoice: "INV-0112", note: "Prorated for 14 days" },
];

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "01 Dec 2026", the kit's one date format. */
function longDate(date: string): string {
  const parsed = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return date;
  return `${String(parsed.getUTCDate()).padStart(2, "0")} ${MONTHS[parsed.getUTCMonth()]} ${parsed.getUTCFullYear()}`;
}

/** The name BillingSchedule gives each row's pencil, so focus can return to it. */
function editLabel(charge: Charge): string {
  return `Edit ${charge.label.replaceAll(" · ", " ")}, ${longDate(charge.date)}`;
}

function money(value: number): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(value);
}

/**
 * The edit flow for scheduled charges, built in your app around BillingSchedule: onEditCharge opens a kit
 * Drawer (date, amount, which parts of a split fee), Skip this month asks once in a kit AlertDialog. After
 * Save or Skip, focus goes back to the row and a polite status says what changed.
 */
export function BillingScheduleEditDemo() {
  const uid = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [rows, setRows] = useState(START);
  const [editId, setEditId] = useState<string | null>(null);
  const [skipId, setSkipId] = useState<string | null>(null);
  const [status, setStatus] = useState("");
  /** After Save or Skip, focus lands on this row's pencil (or the table) once the overlay has closed. */
  const focusAfter = useRef<string | null>(null);

  const [date, setDate] = useState("");
  const [amount, setAmount] = useState<number | null>(null);
  const [scope, setScope] = useState<"this" | "rest">("this");
  const [amountError, setAmountError] = useState("");

  const editing = rows.find((charge) => charge.id === editId) ?? null;
  const skipping = rows.find((charge) => charge.id === skipId) ?? null;

  useEffect(() => {
    if (editId || skipId || !focusAfter.current) return;
    const target = focusAfter.current;
    focusAfter.current = null;
    // Runs after the Drawer or AlertDialog gives focus back to its opener, so the moved row wins.
    const frame = requestAnimationFrame(() => {
      const root = rootRef.current;
      if (!root) return;
      const charge = rows.find((item) => item.id === target);
      const pencil = charge ? root.querySelector<HTMLElement>(`button[aria-label="${CSS.escape(editLabel(charge))}"]`) : null;
      (pencil ?? root.querySelector<HTMLElement>("[data-charge-table='schedule']"))?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [editId, skipId, rows]);

  function openEdit(charge: Charge) {
    setDate(charge.date);
    setAmount(charge.value ?? null);
    setScope("this");
    setAmountError("");
    setEditId(charge.id);
  }

  function save() {
    if (!editing) return;
    if (amount === null || amount <= 0) {
      setAmountError("Enter an amount above 0.");
      return;
    }
    setRows((current) =>
      current.map((charge) => (charge.id === editing.id ? { ...charge, date, value: amount, amount: money(amount) } : charge)),
    );
    setStatus(`${editing.label} moved to ${longDate(date)}`);
    focusAfter.current = editing.id;
    setEditId(null);
  }

  function skip() {
    if (!skipping) return;
    setRows((current) => current.filter((charge) => charge.id !== skipping.id));
    setStatus(`Skipped ${skipping.label}, ${longDate(skipping.date)}`);
    focusAfter.current = skipping.id;
    setSkipId(null);
  }

  return (
    <div ref={rootRef} style={{ display: "flex", flexDirection: "column", gap: "var(--space-3)", minWidth: 0 }}>
      <BillingSchedule view="full" charges={rows} description="Pro plan" onEditCharge={openEdit} />
      <p
        role="status"
        style={{ margin: 0, fontSize: "var(--type-size-caption)", lineHeight: "var(--type-line-ui-xs)", color: "var(--text-fg-muted)" }}
      >
        {status}
      </p>

      <Drawer
        open={editing !== null}
        side="right"
        size="md"
        title={editing?.label ?? "Edit charge"}
        description={editing ? `${editing.invoice ? `${editing.invoice} · ` : ""}was ${longDate(editing.date)}` : undefined}
        onClose={() => setEditId(null)}
        footerStart={
          editing ? (
            <Button
              size="sm"
              appearance="ghost"
              mode="neutral"
              onClick={() => {
                setEditId(null);
                setSkipId(editing.id);
              }}
            >
              Skip this month
            </Button>
          ) : null
        }
        footer={
          <>
            <Button size="sm" appearance="outline" mode="neutral" onClick={() => setEditId(null)}>
              Cancel
            </Button>
            <Button size="sm" onClick={save}>
              Save changes
            </Button>
          </>
        }
      >
        {editing ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-4)" }}>
            <Field label="Charge date" htmlFor={`${uid}-date`}>
              <DatePicker id={`${uid}-date`} value={date} onValueChange={(value: string) => setDate(value)} />
            </Field>
            <Field label="Amount" htmlFor={`${uid}-amount`} error={amountError || undefined}>
              <CurrencyInput
                id={`${uid}-amount`}
                currency="USD"
                value={amount}
                min={0}
                error={Boolean(amountError)}
                steppers={false}
                onChange={(value) => {
                  setAmount(value);
                  if (amountError) setAmountError("");
                }}
              />
            </Field>
            {editing.splitLabel ? (
              <RadioGroup
                name={`${uid}-scope`}
                legend="Apply to"
                size="md"
                value={scope}
                onChange={(value) => setScope(value === "rest" ? "rest" : "this")}
                options={[
                  { value: "this", label: "This charge only" },
                  { value: "rest", label: editing.splitLabel },
                ]}
              />
            ) : null}
          </div>
        ) : null}
      </Drawer>

      <AlertDialog
        open={skipping !== null}
        tone="warning"
        title={skipping ? `Skip the ${longDate(skipping.date)} charge?` : "Skip this charge?"}
        description={skipping ? `${skipping.label} (${skipping.amount}) won’t be charged this month. It doesn’t move to a later date.` : ""}
        actionLabel="Skip charge"
        onCancel={() => {
          if (skipping) focusAfter.current = skipping.id;
          setSkipId(null);
        }}
        onAction={skip}
      />
    </div>
  );
}
