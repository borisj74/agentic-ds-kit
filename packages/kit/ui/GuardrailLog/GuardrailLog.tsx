"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { ChevronDown, ShieldAlert } from "lucide-react";
import { ICON_STROKE } from "../../lib/icon";
import { Alert } from "../Alert";
import { AlertDialog } from "../AlertDialog";
import { Avatar } from "../Avatar";
import { Badge } from "../Badge";
import { Button } from "../Button";
import { CodeSnippet } from "../CodeSnippet";
import { Empty } from "../Empty";
import { Field } from "../Field";
import { FilterBar } from "../FilterBar";
import { Link } from "../Link";
import { RadioGroup } from "../RadioGroup";
import { Textarea } from "../Textarea";
import { cx } from "../shared/cx";
import { nisthaAttr } from "../shared/inspect";
import { VERDICTS, VERDICT_LABEL, agentNames, filterEvents, ruleNames, summaryLine } from "./guardrailLog.logic";
import type { GuardrailEvent, GuardrailFilters, GuardrailLogProps, GuardrailOverrideStatus, GuardrailVerdict } from "./GuardrailLog.types";
import styles from "./GuardrailLog.module.css";

export type {
  GuardrailLogProps,
  GuardrailEvent,
  GuardrailRule,
  GuardrailAgent,
  GuardrailFilters,
  GuardrailVerdict,
  GuardrailOverrideStatus,
} from "./GuardrailLog.types";

// Flagged is the mildest verdict: a neutral outline badge, so red and amber carry the ones that changed the action.
const VERDICT_TONE: Record<GuardrailVerdict, "danger" | "warning" | "neutral"> = { blocked: "danger", rewritten: "warning", flagged: "neutral" };
const VERDICT_APPEARANCE: Record<GuardrailVerdict, "soft" | "outline"> = { blocked: "soft", rewritten: "soft", flagged: "outline" };
const DEFAULT_TIMES = ["Today", "This week", "This month"];
const ANY = "__any";

type FilterKey = keyof GuardrailFilters;

/** The override form shows on its own while a request is on its way or failed, so the reason stays in view. */
const formStaysOpen = (status: GuardrailOverrideStatus) => status === "sending" || status === "error";

/**
 * Every time a policy rule stepped in on an agent by itself: blocked, rewritten or flagged. A row opens
 * where it sits to show what the agent tried, the rule and its owner, and a way to ask that owner for
 * an override in the same item.
 */
export function GuardrailLog({
  events,
  title = "Guardrails",
  filters: filtersProp,
  onFiltersChange,
  timeOptions = DEFAULT_TIMES,
  selectedId: selectedProp,
  onSelect,
  onRequestOverride,
  overrideStatus = "idle",
  compact = false,
  className,
  ref,
  ...rest
}: GuardrailLogProps) {
  const base = useId();
  const titleId = `${base}-title`;
  const [innerFilters, setInnerFilters] = useState<GuardrailFilters>({});
  const [innerSelected, setInnerSelected] = useState<string | null>(null);
  const [openFilter, setOpenFilter] = useState<FilterKey | undefined>();
  const [reason, setReason] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [requesting, setRequesting] = useState(() => formStaysOpen(overrideStatus));
  const rowRefs = useRef(new Map<string, HTMLButtonElement | null>());
  const reasonRef = useRef<HTMLTextAreaElement | null>(null);
  const requestRef = useRef<HTMLButtonElement | null>(null);
  const focusNext = useRef<"reason" | "request" | null>(null);
  const filters = filtersProp ?? innerFilters;
  const selectedId = selectedProp === undefined ? innerSelected : selectedProp;
  const selected = events.find((e) => e.id === selectedId) ?? null;
  const shown = filterEvents(events, filters);

  // Another item opening starts with an empty reason and the actions, not the form.
  const [shownId, setShownId] = useState(selectedId);
  if (shownId !== selectedId) {
    setShownId(selectedId);
    setReason("");
    setConfirming(false);
    setRequesting(formStaysOpen(overrideStatus));
  }

  // Opening the form puts focus in the reason; Cancel hands it back to Request override.
  useEffect(() => {
    if (focusNext.current === "reason") reasonRef.current?.focus();
    if (focusNext.current === "request") requestRef.current?.focus();
    focusNext.current = null;
  }, [requesting]);

  if (compact) {
    const latest = events[0];
    return (
      <section {...rest} {...nisthaAttr("guardraillog", rest)} ref={ref} className={cx(styles.compact, className)} aria-label={title}>
        <ShieldAlert size={16} strokeWidth={ICON_STROKE} className={styles.compactIcon} aria-hidden="true" />
        <span className={styles.compactSummary}>{summaryLine(events)}</span>
        {latest ? (
          <span className={styles.compactLatest}>
            <Badge tone={VERDICT_TONE[latest.verdict]} appearance={VERDICT_APPEARANCE[latest.verdict]} size="sm">
              {VERDICT_LABEL[latest.verdict]}
            </Badge>
            <span className={styles.compactText}>
              {latest.summary ?? latest.rule.name} · {latest.agent.name} · {latest.at}
            </span>
          </span>
        ) : null}
      </section>
    );
  }

  function setFilters(next: GuardrailFilters) {
    if (filtersProp === undefined) setInnerFilters(next);
    onFiltersChange?.(next);
  }

  function select(id: string | null) {
    if (selectedProp === undefined) setInnerSelected(id);
    onSelect?.(id);
  }

  function handleRowKey(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    const next = shown[index + (event.key === "ArrowDown" ? 1 : -1)];
    if (next) rowRefs.current.get(next.id)?.focus();
  }

  function openForm() {
    focusNext.current = "reason";
    setRequesting(true);
  }

  function cancelForm() {
    focusNext.current = "request";
    setRequesting(false);
    setReason("");
  }

  const options: Record<FilterKey, { label: string; values: { value: string; label: string }[] }> = {
    verdict: { label: "Verdict", values: VERDICTS.map((v) => ({ value: v, label: VERDICT_LABEL[v] })) },
    rule: { label: "Rule", values: ruleNames(events).map((r) => ({ value: r, label: r })) },
    agent: { label: "Agent", values: agentNames(events).map((a) => ({ value: a, label: a })) },
    time: { label: "Time", values: timeOptions.map((t) => ({ value: t, label: t })) },
  };
  const filterKeys: FilterKey[] = ["verdict", "rule", "agent", "time"];
  const valueLabel = (key: FilterKey) =>
    key === "verdict" && filters.verdict ? VERDICT_LABEL[filters.verdict] : (filters[key] as string | undefined);

  function renderOverride(event: GuardrailEvent) {
    if (!onRequestOverride || event.id !== selectedId) return null;
    if (overrideStatus === "sent") {
      return (
        <div className={styles.swap}>
          <Alert variant="success">{`Request sent to ${event.rule.owner}. You'll hear back in the run.`}</Alert>
        </div>
      );
    }
    if (!requesting) return null;
    const sending = overrideStatus === "sending";
    return (
      <section className={cx(styles.form, styles.swap)} aria-labelledby={`${base}-override`}>
        <h3 id={`${base}-override`} className={styles.srOnly}>
          Request override
        </h3>
        <Field label="Why should this run anyway?" htmlFor={`${base}-reason`} hint={`${event.rule.owner} reviews the request.`}>
          <Textarea
            ref={reasonRef}
            id={`${base}-reason`}
            rows={3}
            value={reason}
            disabled={sending}
            onChange={setReason}
            placeholder="Customer has a signed exception for this refund."
          />
        </Field>
        {overrideStatus === "error" ? <Alert variant="danger">{"Couldn't send the request. Your reason is kept; try again."}</Alert> : null}
        <div className={styles.actions}>
          <Button size="sm" appearance="ghost" mode="neutral" disabled={sending} onClick={cancelForm}>
            Cancel
          </Button>
          <Button
            size="sm"
            appearance="solid"
            mode="primary"
            disabled={!reason.trim() || sending}
            iconStart={sending ? "LoaderCircle" : undefined}
            className={sending ? styles.sending : undefined}
            onClick={() => setConfirming(true)}
          >
            {sending ? "Sending…" : "Submit request"}
          </Button>
        </div>
      </section>
    );
  }

  return (
    <section
      {...rest}
      {...nisthaAttr("guardraillog", rest)}
      ref={ref}
      className={cx(styles.root, className)}
      aria-labelledby={titleId}
    >
      <header className={styles.header}>
        <ShieldAlert size={16} strokeWidth={ICON_STROKE} className={styles.titleIcon} aria-hidden="true" />
        <h2 id={titleId} className={styles.title}>
          {title}
        </h2>
        <span className={styles.summary}>{summaryLine(shown)}</span>
      </header>

      <FilterBar
        size="sm"
        ariaLabel="Filter rule events"
        filters={filterKeys.map((key) => ({ id: key, label: options[key].label, value: valueLabel(key) }))}
        openId={openFilter}
        onFilterClick={(id) => setOpenFilter((current) => (current === id ? undefined : (id as FilterKey)))}
        renderOptions={(id) => {
          const key = id as FilterKey;
          return (
            <RadioGroup
              name={`${base}-${key}`}
              legend={options[key].label}
              size="sm"
              options={[{ value: ANY, label: "Any" }, ...options[key].values]}
              value={(filters[key] as string | undefined) ?? ANY}
              onChange={(value) => {
                setFilters({ ...filters, [key]: value === ANY ? undefined : value });
                setOpenFilter(undefined);
              }}
            />
          );
        }}
        onClear={() => {
          setFilters({});
          setOpenFilter(undefined);
        }}
      />

      {shown.length === 0 ? (
        <Empty icon={ShieldAlert} title="No rule has fired in this window" description="Try another time window or clear the filters." />
      ) : (
        <ul className={styles.list} aria-label="Rule events, newest first">
          {shown.map((event, index) => {
            const open = event.id === selectedId;
            const rowId = `${base}-row-${index}`;
            const panelId = `${base}-panel-${index}`;
            const showActions = open && overrideStatus !== "sent" && !requesting;
            return (
              <li key={event.id} className={styles.item}>
                <button
                  type="button"
                  id={rowId}
                  ref={(node) => {
                    rowRefs.current.set(event.id, node);
                  }}
                  className={styles.row}
                  aria-expanded={open}
                  aria-controls={panelId}
                  onClick={() => select(open ? null : event.id)}
                  onKeyDown={(e) => handleRowKey(e, index)}
                >
                  <span className={styles.lane}>
                    <Badge tone={VERDICT_TONE[event.verdict]} appearance={VERDICT_APPEARANCE[event.verdict]} size="sm">
                      {VERDICT_LABEL[event.verdict]}
                    </Badge>
                  </span>
                  <span className={styles.rowMain}>
                    {/* What happened leads; the rule and the agent drop to the caption. The raw call is in the open item. */}
                    <span className={styles.lead}>{event.summary ?? event.rule.name}</span>
                    <span className={styles.caption}>
                      {event.agent.src ? <Avatar name={event.agent.name} src={event.agent.src} size="xs" /> : null}
                      <span className={styles.captionText}>{event.summary ? `${event.rule.name} · ${event.agent.name}` : event.agent.name}</span>
                    </span>
                  </span>
                  <span className={styles.at}>{event.at}</span>
                  <ChevronDown size={16} strokeWidth={ICON_STROKE} className={styles.chevron} aria-hidden="true" />
                </button>
                <div id={panelId} role="region" aria-labelledby={rowId} className={cx(styles.panel, open && styles.panelOpen)}>
                  <div className={styles.panelInner}>
                    <div className={styles.body}>
                      <Attempt event={event} />
                      <div className={styles.ruleBlock}>
                        <p className={styles.ruleText}>{event.rule.text}</p>
                        <p className={styles.owner}>Owner: {event.rule.owner}</p>
                      </div>
                      {showActions && (event.runHref || onRequestOverride) ? (
                        <div className={styles.actions}>
                          {event.runHref ? (
                            <Link href={event.runHref} variant="standalone" className={styles.runLink}>
                              Open the run
                            </Link>
                          ) : null}
                          {onRequestOverride ? (
                            <Button ref={requestRef} size="sm" appearance="outline" mode="neutral" onClick={openForm}>
                              Request override
                            </Button>
                          ) : null}
                        </div>
                      ) : null}
                      {open ? renderOverride(event) : null}
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <AlertDialog
        open={confirming && Boolean(selected)}
        title="Send override request?"
        description={
          selected
            ? `${selected.rule.owner} will be asked to let "${selected.rule.name}" allow this ${selected.verdict === "flagged" ? "action" : "run"} once.`
            : ""
        }
        actionLabel="Send request"
        onCancel={() => setConfirming(false)}
        onAction={() => {
          setConfirming(false);
          if (selected) onRequestOverride?.(selected.id, reason.trim());
        }}
      />
    </section>
  );
}

/** Rewritten: a − / + diff of what the agent tried against what ran. Otherwise the attempt in one CodeSnippet. */
function Attempt({ event }: { event: GuardrailEvent }) {
  if (event.verdict === "rewritten" && event.sentInstead) {
    return (
      <div className={styles.diff} role="group" aria-label="What the agent tried and what ran instead">
        <p className={cx(styles.diffLine, styles.removed)}>
          <span className={styles.mark} aria-hidden="true">
            −
          </span>
          <span className={styles.srOnly}>Tried: </span>
          <span className={styles.diffText}>{event.attempted}</span>
        </p>
        <p className={cx(styles.diffLine, styles.added)}>
          <span className={styles.mark} aria-hidden="true">
            +
          </span>
          <span className={styles.srOnly}>Ran instead: </span>
          <span className={styles.diffText}>{event.sentInstead}</span>
        </p>
      </div>
    );
  }
  return <CodeSnippet code={event.attempted} title={`What ${event.agent.name} tried`} wrap />;
}
